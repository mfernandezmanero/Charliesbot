from fastapi import APIRouter, HTTPException, Depends, Response
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime
import csv
import io

from database import get_db
from models import User, Conversation, Message
from auth_utils import get_current_user

router = APIRouter()

class MessageResponse(BaseModel):
    id: str
    role: str
    content: str
    timestamp: datetime
    metadata: Optional[Dict[str, Any]] = None

class ConversationResponse(BaseModel):
    id: str
    user_email: Optional[str] = None
    started_at: datetime
    ended_at: Optional[datetime] = None
    message_count: int
    status: str
    source: str
    rating: Optional[int] = None
    feedback: Optional[str] = None
    messages: List[MessageResponse] = []

class ConversationsListResponse(BaseModel):
    conversations: List[ConversationResponse]
    total: int
    page: int
    total_pages: int

@router.get("", response_model=ConversationsListResponse)
async def get_conversations(
    page: int = 1,
    limit: int = 20,
    status: Optional[str] = None,
    source: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Build query
    query = db.query(Conversation).filter(Conversation.user_id == current_user.id)
    
    # Apply filters
    if status and status != 'all':
        query = query.filter(Conversation.status == status)
    
    if source and source != 'all':
        query = query.filter(Conversation.source == source)
    
    # Get total count
    total = query.count()
    
    # Apply pagination
    offset = (page - 1) * limit
    conversations = query.order_by(desc(Conversation.started_at)).offset(offset).limit(limit).all()
    
    # Calculate total pages
    total_pages = (total + limit - 1) // limit
    
    # Build response
    conversation_responses = []
    for conv in conversations:
        # Get message count
        message_count = db.query(Message).filter(Message.conversation_id == conv.id).count()
        
        # Get messages for this conversation (limit to recent ones for performance)
        messages = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.timestamp).limit(50).all()
        
        message_responses = [
            MessageResponse(
                id=msg.id,
                role=msg.role,
                content=msg.content,
                timestamp=msg.timestamp,
                metadata=msg.metadata
            )
            for msg in messages
        ]
        
        conversation_responses.append(
            ConversationResponse(
                id=conv.id,
                user_email=conv.user_email,
                started_at=conv.started_at,
                ended_at=conv.ended_at,
                message_count=message_count,
                status=conv.status,
                source=conv.source,
                rating=conv.rating,
                feedback=conv.feedback,
                messages=message_responses
            )
        )
    
    return ConversationsListResponse(
        conversations=conversation_responses,
        total=total,
        page=page,
        total_pages=total_pages
    )

@router.get("/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Get all messages for this conversation
    messages = db.query(Message).filter(Message.conversation_id == conversation.id).order_by(Message.timestamp).all()
    
    message_responses = [
        MessageResponse(
            id=msg.id,
            role=msg.role,
            content=msg.content,
            timestamp=msg.timestamp,
            metadata=msg.metadata
        )
        for msg in messages
    ]
    
    return ConversationResponse(
        id=conversation.id,
        user_email=conversation.user_email,
        started_at=conversation.started_at,
        ended_at=conversation.ended_at,
        message_count=len(messages),
        status=conversation.status,
        source=conversation.source,
        rating=conversation.rating,
        feedback=conversation.feedback,
        messages=message_responses
    )

@router.get("/export")
async def export_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get all conversations for the user
    conversations = db.query(Conversation).filter(Conversation.user_id == current_user.id).order_by(desc(Conversation.started_at)).all()
    
    # Create CSV content
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write headers
    writer.writerow([
        'Conversation ID',
        'User Email',
        'Started At',
        'Ended At',
        'Status',
        'Source',
        'Message Count',
        'Rating',
        'Feedback',
        'Duration (minutes)',
        'Messages'
    ])
    
    # Write data
    for conv in conversations:
        # Get messages
        messages = db.query(Message).filter(Message.conversation_id == conv.id).order_by(Message.timestamp).all()
        
        # Calculate duration
        duration = None
        if conv.ended_at:
            duration = int((conv.ended_at - conv.started_at).total_seconds() / 60)
        
        # Format messages
        messages_text = " | ".join([f"{msg.role}: {msg.content[:100]}..." if len(msg.content) > 100 else f"{msg.role}: {msg.content}" for msg in messages])
        
        writer.writerow([
            conv.id,
            conv.user_email or 'Anonymous',
            conv.started_at.isoformat(),
            conv.ended_at.isoformat() if conv.ended_at else '',
            conv.status,
            conv.source,
            len(messages),
            conv.rating or '',
            conv.feedback or '',
            duration or '',
            messages_text
        ])
    
    # Prepare response
    output.seek(0)
    csv_content = output.getvalue()
    output.close()
    
    # Return CSV file
    headers = {
        'Content-Disposition': f'attachment; filename="conversation-logs-{datetime.now().strftime("%Y%m%d")}.csv"'
    }
    
    return Response(
        content=csv_content,
        media_type='text/csv',
        headers=headers
    )

@router.get("/stats/overview")
async def get_conversation_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Get basic stats
    total_conversations = db.query(Conversation).filter(Conversation.user_id == current_user.id).count()
    
    active_conversations = db.query(Conversation).filter(
        Conversation.user_id == current_user.id,
        Conversation.status == 'active'
    ).count()
    
    completed_conversations = db.query(Conversation).filter(
        Conversation.user_id == current_user.id,
        Conversation.status == 'completed'
    ).count()
    
    # Get total messages
    total_messages = db.query(Message).join(Conversation).filter(
        Conversation.user_id == current_user.id
    ).count()
    
    # Get average messages per conversation
    avg_messages = total_messages / total_conversations if total_conversations > 0 else 0
    
    # Get conversations by source
    source_stats = db.query(
        Conversation.source,
        func.count(Conversation.id).label('count')
    ).filter(
        Conversation.user_id == current_user.id
    ).group_by(Conversation.source).all()
    
    source_breakdown = {source: count for source, count in source_stats}
    
    # Get recent activity (last 7 days)
    from datetime import timedelta
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    
    recent_conversations = db.query(Conversation).filter(
        Conversation.user_id == current_user.id,
        Conversation.started_at >= seven_days_ago
    ).count()
    
    return {
        "total_conversations": total_conversations,
        "active_conversations": active_conversations,
        "completed_conversations": completed_conversations,
        "total_messages": total_messages,
        "average_messages_per_conversation": round(avg_messages, 1),
        "source_breakdown": source_breakdown,
        "recent_activity": {
            "last_7_days": recent_conversations
        }
    }