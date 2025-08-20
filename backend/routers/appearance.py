from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import os
import shutil
import uuid

from database import get_db
from models import User, AppearanceSettings
from auth_utils import get_current_user

router = APIRouter()

class AppearanceSettingsResponse(BaseModel):
    bot_name: str
    chat_bubble_style: str
    avatar_url: Optional[str] = None
    header_color: str
    primary_color: str
    text_color: str
    background_color: str
    border_radius: str

class AppearanceSettingsUpdate(BaseModel):
    bot_name: Optional[str] = None
    chat_bubble_style: Optional[str] = None
    header_color: Optional[str] = None
    primary_color: Optional[str] = None
    text_color: Optional[str] = None
    background_color: Optional[str] = None
    border_radius: Optional[str] = None

def get_or_create_appearance_settings(user: User, db: Session) -> AppearanceSettings:
    """Get existing appearance settings or create default ones"""
    settings = db.query(AppearanceSettings).filter(AppearanceSettings.user_id == user.id).first()
    
    if not settings:
        settings = AppearanceSettings(
            user_id=user.id,
            bot_name="CharliBot",
            chat_bubble_style="modern",
            header_color="#3b82f6",
            primary_color="#3b82f6",
            text_color="#1f2937",
            background_color="#ffffff",
            border_radius="medium"
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    
    return settings

@router.get("/settings", response_model=AppearanceSettingsResponse)
async def get_appearance_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_appearance_settings(current_user, db)
    
    return AppearanceSettingsResponse(
        bot_name=settings.bot_name,
        chat_bubble_style=settings.chat_bubble_style,
        avatar_url=settings.avatar_url,
        header_color=settings.header_color,
        primary_color=settings.primary_color,
        text_color=settings.text_color,
        background_color=settings.background_color,
        border_radius=settings.border_radius
    )

@router.put("/settings", response_model=AppearanceSettingsResponse)
async def update_appearance_settings(
    settings_update: AppearanceSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_appearance_settings(current_user, db)
    
    # Update fields that are provided
    if settings_update.bot_name is not None:
        settings.bot_name = settings_update.bot_name
    if settings_update.chat_bubble_style is not None:
        settings.chat_bubble_style = settings_update.chat_bubble_style
    if settings_update.header_color is not None:
        settings.header_color = settings_update.header_color
    if settings_update.primary_color is not None:
        settings.primary_color = settings_update.primary_color
    if settings_update.text_color is not None:
        settings.text_color = settings_update.text_color
    if settings_update.background_color is not None:
        settings.background_color = settings_update.background_color
    if settings_update.border_radius is not None:
        settings.border_radius = settings_update.border_radius
    
    db.commit()
    db.refresh(settings)
    
    return AppearanceSettingsResponse(
        bot_name=settings.bot_name,
        chat_bubble_style=settings.chat_bubble_style,
        avatar_url=settings.avatar_url,
        header_color=settings.header_color,
        primary_color=settings.primary_color,
        text_color=settings.text_color,
        background_color=settings.background_color,
        border_radius=settings.border_radius
    )

@router.post("/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Validate file type
    allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only image files are allowed")
    
    # Validate file size (5MB max)
    if file.size and file.size > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be less than 5MB")
    
    # Create avatars directory if it doesn't exist
    os.makedirs("static/avatars", exist_ok=True)
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1] if file.filename else 'jpg'
    filename = f"{uuid.uuid4()}.{file_extension}"
    file_path = f"static/avatars/{filename}"
    
    try:
        # Save uploaded file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Update appearance settings
        settings = get_or_create_appearance_settings(current_user, db)
        
        # Remove old avatar file if exists
        if settings.avatar_url:
            old_file_path = settings.avatar_url.replace('/static/', 'static/')
            if os.path.exists(old_file_path):
                os.remove(old_file_path)
        
        # Update avatar URL
        settings.avatar_url = f"/static/avatars/{filename}"
        db.commit()
        
        return {"avatar_url": settings.avatar_url}
        
    except Exception as e:
        # Clean up file if there was an error
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Failed to upload avatar: {str(e)}")

@router.post("/reset")
async def reset_appearance_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_appearance_settings(current_user, db)
    
    # Remove avatar file if exists
    if settings.avatar_url:
        old_file_path = settings.avatar_url.replace('/static/', 'static/')
        if os.path.exists(old_file_path):
            os.remove(old_file_path)
    
    # Reset to defaults
    settings.bot_name = "CharliBot"
    settings.chat_bubble_style = "modern"
    settings.avatar_url = None
    settings.header_color = "#3b82f6"
    settings.primary_color = "#3b82f6"
    settings.text_color = "#1f2937"
    settings.background_color = "#ffffff"
    settings.border_radius = "medium"
    
    db.commit()
    
    return {"message": "Appearance settings reset to default"}