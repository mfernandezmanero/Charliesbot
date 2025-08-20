from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

from database import get_db
from models import User, PlaygroundSettings
from auth_utils import get_current_user
from rag_engine import rag_engine

router = APIRouter()

class PlaygroundSettingsResponse(BaseModel):
    temperature: float
    max_tokens: int
    system_prompt: Optional[str] = None
    enable_rag: bool
    rag_similarity_threshold: float
    rag_max_results: int

class PlaygroundSettingsUpdate(BaseModel):
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    system_prompt: Optional[str] = None
    enable_rag: Optional[bool] = None
    rag_similarity_threshold: Optional[float] = None
    rag_max_results: Optional[int] = None

class ChatMessage(BaseModel):
    message: str
    context: Optional[Dict[str, Any]] = None

class ChatResponse(BaseModel):
    message: str
    sources: List[str] = []
    confidence: float = 0.0
    context_used: bool = False

def get_or_create_playground_settings(user: User, db: Session) -> PlaygroundSettings:
    """Get existing playground settings or create default ones"""
    settings = db.query(PlaygroundSettings).filter(PlaygroundSettings.user_id == user.id).first()
    
    if not settings:
        default_system_prompt = """You are CharliBot, a helpful AI assistant. You provide accurate, concise, and friendly responses based on the knowledge you have been trained on.

When answering questions:
- Be helpful and informative
- Stay on topic and relevant
- If you're unsure about something, acknowledge it
- Use the provided context from documents when available
- Maintain a professional yet friendly tone"""
        
        settings = PlaygroundSettings(
            user_id=user.id,
            temperature=0.7,
            max_tokens=1000,
            system_prompt=default_system_prompt,
            enable_rag=True,
            rag_similarity_threshold=0.7,
            rag_max_results=5
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    
    return settings

@router.get("/settings", response_model=PlaygroundSettingsResponse)
async def get_playground_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_playground_settings(current_user, db)
    
    return PlaygroundSettingsResponse(
        temperature=settings.temperature,
        max_tokens=settings.max_tokens,
        system_prompt=settings.system_prompt,
        enable_rag=settings.enable_rag,
        rag_similarity_threshold=settings.rag_similarity_threshold,
        rag_max_results=settings.rag_max_results
    )

@router.put("/settings", response_model=PlaygroundSettingsResponse)
async def update_playground_settings(
    settings_update: PlaygroundSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_playground_settings(current_user, db)
    
    # Update fields that are provided
    if settings_update.temperature is not None:
        if not 0.0 <= settings_update.temperature <= 1.0:
            raise HTTPException(status_code=400, detail="Temperature must be between 0.0 and 1.0")
        settings.temperature = settings_update.temperature
    
    if settings_update.max_tokens is not None:
        if not 1 <= settings_update.max_tokens <= 4000:
            raise HTTPException(status_code=400, detail="Max tokens must be between 1 and 4000")
        settings.max_tokens = settings_update.max_tokens
    
    if settings_update.system_prompt is not None:
        settings.system_prompt = settings_update.system_prompt
    
    if settings_update.enable_rag is not None:
        settings.enable_rag = settings_update.enable_rag
    
    if settings_update.rag_similarity_threshold is not None:
        if not 0.0 <= settings_update.rag_similarity_threshold <= 1.0:
            raise HTTPException(status_code=400, detail="RAG similarity threshold must be between 0.0 and 1.0")
        settings.rag_similarity_threshold = settings_update.rag_similarity_threshold
    
    if settings_update.rag_max_results is not None:
        if not 1 <= settings_update.rag_max_results <= 20:
            raise HTTPException(status_code=400, detail="RAG max results must be between 1 and 20")
        settings.rag_max_results = settings_update.rag_max_results
    
    db.commit()
    db.refresh(settings)
    
    return PlaygroundSettingsResponse(
        temperature=settings.temperature,
        max_tokens=settings.max_tokens,
        system_prompt=settings.system_prompt,
        enable_rag=settings.enable_rag,
        rag_similarity_threshold=settings.rag_similarity_threshold,
        rag_max_results=settings.rag_max_results
    )

@router.post("/chat", response_model=ChatResponse)
async def chat_with_bot(
    chat_message: ChatMessage,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # Get user's playground settings
        settings = get_or_create_playground_settings(current_user, db)
        
        # Convert settings to dict for RAG engine
        settings_dict = {
            "temperature": settings.temperature,
            "max_tokens": settings.max_tokens,
            "system_prompt": settings.system_prompt,
            "enable_rag": settings.enable_rag,
            "rag_similarity_threshold": settings.rag_similarity_threshold,
            "rag_max_results": settings.rag_max_results
        }
        
        # Override with any context settings
        if chat_message.context and chat_message.context.get("settings"):
            settings_dict.update(chat_message.context["settings"])
        
        # Generate response using RAG engine
        response = rag_engine.generate_response(
            user_id=current_user.id,
            query=chat_message.message,
            conversation_history=chat_message.context.get("conversation_history", []) if chat_message.context else [],
            settings=settings_dict
        )
        
        return ChatResponse(
            message=response["message"],
            sources=response.get("sources", []),
            confidence=response.get("confidence", 0.0),
            context_used=response.get("context_used", False)
        )
        
    except Exception as e:
        # Return a fallback response if there's an error
        return ChatResponse(
            message="I apologize, but I'm having trouble processing your request right now. Please try again later.",
            sources=[],
            confidence=0.0,
            context_used=False
        )

@router.get("/stats")
async def get_playground_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get statistics about the user's knowledge base for the playground"""
    try:
        stats = rag_engine.get_collection_stats(current_user.id)
        
        # Get document count from database
        from models import Document
        document_count = db.query(Document).filter(
            Document.user_id == current_user.id,
            Document.status == 'completed'
        ).count()
        
        return {
            "total_documents": document_count,
            "total_chunks": stats.get("total_chunks", 0),
            "collection_name": stats.get("collection_name", f"user_{current_user.id}"),
            "rag_enabled": True
        }
    except Exception as e:
        return {
            "total_documents": 0,
            "total_chunks": 0,
            "collection_name": f"user_{current_user.id}",
            "rag_enabled": False,
            "error": str(e)
        }