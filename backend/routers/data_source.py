from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel, HttpUrl
from typing import List, Optional
import os
import shutil
import PyPDF2
import requests
from bs4 import BeautifulSoup
from datetime import datetime
import aiofiles

from database import get_db
from models import User, Document, DocumentChunk
from auth_utils import get_current_user
from rag_engine import rag_engine

router = APIRouter()

class DocumentResponse(BaseModel):
    id: str
    name: str
    type: str
    status: str
    url: Optional[str] = None
    size: Optional[int] = None
    pages: Optional[int] = None
    created_at: datetime
    processed_at: Optional[datetime] = None
    error: Optional[str] = None

class URLCrawlRequest(BaseModel):
    url: HttpUrl

def extract_pdf_content(file_path: str) -> tuple[str, int]:
    """Extract text content from PDF file"""
    try:
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            content = ""
            
            for page in pdf_reader.pages:
                content += page.extract_text() + "\n"
            
            return content.strip(), len(pdf_reader.pages)
    except Exception as e:
        raise Exception(f"Failed to extract PDF content: {str(e)}")

def crawl_website_content(url: str) -> str:
    """Crawl content from a website URL"""
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(str(url), headers=headers, timeout=30)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Remove script and style elements
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.decompose()
        
        # Get text content
        content = soup.get_text()
        
        # Clean up text
        lines = (line.strip() for line in content.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        content = ' '.join(chunk for chunk in chunks if chunk)
        
        return content
    except Exception as e:
        raise Exception(f"Failed to crawl website: {str(e)}")

async def process_document_background(document_id: str, db: Session):
    """Background task to process document content"""
    try:
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            return
        
        # Update status to processing
        document.status = 'processing'
        db.commit()
        
        content = ""
        pages = None
        
        if document.type == 'pdf' and document.file_path:
            content, pages = extract_pdf_content(document.file_path)
            document.pages = pages
        elif document.type == 'url' and document.url:
            content = crawl_website_content(document.url)
        
        # Store content
        document.content = content
        document.processed_at = datetime.utcnow()
        
        # Add to vector database
        chunk_ids = rag_engine.add_document(
            user_id=document.user_id,
            document_id=document.id,
            content=content,
            metadata={
                "name": document.name,
                "type": document.type,
                "url": document.url
            }
        )
        
        # Store chunks in database
        for i, chunk_id in enumerate(chunk_ids):
            chunk = DocumentChunk(
                document_id=document.id,
                content=content,  # This would be the actual chunk content in a real implementation
                embedding_id=chunk_id,
                chunk_index=i
            )
            db.add(chunk)
        
        document.status = 'completed'
        db.commit()
        
    except Exception as e:
        # Update document with error status
        document = db.query(Document).filter(Document.id == document_id).first()
        if document:
            document.status = 'error'
            document.error_message = str(e)
            db.commit()

@router.post("/pdf", response_model=DocumentResponse)
async def upload_pdf(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Create uploads directory if it doesn't exist
    os.makedirs("uploads", exist_ok=True)
    
    # Save uploaded file
    file_path = f"uploads/{current_user.id}_{file.filename}"
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
    
    # Get file size
    file_size = os.path.getsize(file_path)
    
    # Create document record
    document = Document(
        user_id=current_user.id,
        name=file.filename,
        type='pdf',
        file_path=file_path,
        size=file_size,
        status='pending'
    )
    
    db.add(document)
    db.commit()
    db.refresh(document)
    
    # Process document in background
    background_tasks.add_task(process_document_background, document.id, db)
    
    return DocumentResponse(
        id=document.id,
        name=document.name,
        type=document.type,
        status=document.status,
        url=document.url,
        size=document.size,
        pages=document.pages,
        created_at=document.created_at,
        processed_at=document.processed_at,
        error=document.error_message
    )

@router.post("/url", response_model=DocumentResponse)
async def crawl_url(
    background_tasks: BackgroundTasks,
    url_data: URLCrawlRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Extract domain name for display
    from urllib.parse import urlparse
    parsed_url = urlparse(str(url_data.url))
    name = f"{parsed_url.netloc}{parsed_url.path}"
    
    # Create document record
    document = Document(
        user_id=current_user.id,
        name=name,
        type='url',
        url=str(url_data.url),
        status='pending'
    )
    
    db.add(document)
    db.commit()
    db.refresh(document)
    
    # Process document in background
    background_tasks.add_task(process_document_background, document.id, db)
    
    return DocumentResponse(
        id=document.id,
        name=document.name,
        type=document.type,
        status=document.status,
        url=document.url,
        size=document.size,
        pages=document.pages,
        created_at=document.created_at,
        processed_at=document.processed_at,
        error=document.error_message
    )

@router.get("/documents", response_model=List[DocumentResponse])
async def get_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    documents = db.query(Document).filter(Document.user_id == current_user.id).order_by(Document.created_at.desc()).all()
    
    return [
        DocumentResponse(
            id=doc.id,
            name=doc.name,
            type=doc.type,
            status=doc.status,
            url=doc.url,
            size=doc.size,
            pages=doc.pages,
            created_at=doc.created_at,
            processed_at=doc.processed_at,
            error=doc.error_message
        )
        for doc in documents
    ]

@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Remove from vector database
    rag_engine.remove_document(current_user.id, document_id)
    
    # Remove file if exists
    if document.file_path and os.path.exists(document.file_path):
        os.remove(document.file_path)
    
    # Delete from database
    db.delete(document)
    db.commit()
    
    return {"message": "Document deleted successfully"}

@router.post("/documents/{document_id}/process")
async def process_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document.status != 'pending':
        raise HTTPException(status_code=400, detail="Document is not in pending status")
    
    # Process document in background
    background_tasks.add_task(process_document_background, document.id, db)
    
    return {"message": "Document processing started"}