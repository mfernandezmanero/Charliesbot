from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from database import get_db
from models import User, IntegrationSettings, AppearanceSettings
from auth_utils import get_current_user

router = APIRouter()

class IntegrationSettingsResponse(BaseModel):
    widget_position: str
    widget_size: str
    allowed_domains: List[str]
    enable_branding: bool
    custom_css: Optional[str] = None

class IntegrationSettingsUpdate(BaseModel):
    widget_position: Optional[str] = None
    widget_size: Optional[str] = None
    allowed_domains: Optional[List[str]] = None
    enable_branding: Optional[bool] = None
    custom_css: Optional[str] = None

def get_or_create_integration_settings(user: User, db: Session) -> IntegrationSettings:
    """Get existing integration settings or create default ones"""
    settings = db.query(IntegrationSettings).filter(IntegrationSettings.user_id == user.id).first()
    
    if not settings:
        settings = IntegrationSettings(
            user_id=user.id,
            widget_position="bottom-right",
            widget_size="medium",
            allowed_domains=[],
            enable_branding=True,
            custom_css=""
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    
    return settings

def generate_widget_code(user: User, db: Session) -> str:
    """Generate widget integration code"""
    integration_settings = get_or_create_integration_settings(user, db)
    appearance_settings = db.query(AppearanceSettings).filter(AppearanceSettings.user_id == user.id).first()
    
    # Build configuration object
    config = {
        "userId": user.id,
        "position": integration_settings.widget_position,
        "size": integration_settings.widget_size,
        "branding": integration_settings.enable_branding,
    }
    
    if appearance_settings:
        config.update({
            "botName": appearance_settings.bot_name,
            "headerColor": appearance_settings.header_color,
            "primaryColor": appearance_settings.primary_color,
            "avatarUrl": appearance_settings.avatar_url,
        })
    
    # Generate the widget code
    widget_code = f'''<!-- CharliBot Widget -->
<div id="charlibot-widget"></div>
<script>
  window.CharliBot = window.CharliBot || {{}};
  window.CharliBot.config = {config};
  
  (function() {{
    var script = document.createElement('script');
    script.src = 'https://your-domain.com/widget.js';
    script.async = true;
    document.head.appendChild(script);
  }})();
</script>

{integration_settings.custom_css if integration_settings.custom_css else ""}

<!-- End CharliBot Widget -->'''
    
    return widget_code

def generate_webpage_code(user: User, db: Session) -> str:
    """Generate webpage integration code"""
    integration_settings = get_or_create_integration_settings(user, db)
    appearance_settings = db.query(AppearanceSettings).filter(AppearanceSettings.user_id == user.id).first()
    
    # Build configuration object
    config = {
        "userId": user.id,
        "mode": "webpage",
        "branding": integration_settings.enable_branding,
    }
    
    if appearance_settings:
        config.update({
            "botName": appearance_settings.bot_name,
            "headerColor": appearance_settings.header_color,
            "primaryColor": appearance_settings.primary_color,
            "backgroundColor": appearance_settings.background_color,
            "textColor": appearance_settings.text_color,
            "avatarUrl": appearance_settings.avatar_url,
        })
    
    webpage_code = f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chat with {config.get("botName", "CharliBot")}</title>
    <style>
        body {{
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
        }}
        #charlibot-chat {{
            width: 100%;
            height: 100vh;
        }}
        {integration_settings.custom_css if integration_settings.custom_css else ""}
    </style>
</head>
<body>
    <div id="charlibot-chat"></div>
    
    <script>
        window.CharliBot = window.CharliBot || {{}};
        window.CharliBot.config = {config};
        
        (function() {{
            var script = document.createElement('script');
            script.src = 'https://your-domain.com/chat.js';
            script.async = true;
            document.head.appendChild(script);
        }})();
    </script>
</body>
</html>'''
    
    return webpage_code

def generate_search_code(user: User, db: Session) -> str:
    """Generate search integration code"""
    integration_settings = get_or_create_integration_settings(user, db)
    appearance_settings = db.query(AppearanceSettings).filter(AppearanceSettings.user_id == user.id).first()
    
    # Build configuration object
    config = {
        "userId": user.id,
        "mode": "search",
        "branding": integration_settings.enable_branding,
    }
    
    if appearance_settings:
        config.update({
            "primaryColor": appearance_settings.primary_color,
            "backgroundColor": appearance_settings.background_color,
            "textColor": appearance_settings.text_color,
        })
    
    search_code = f'''<!-- CharliBot Search -->
<div id="charlibot-search">
    <div class="search-container">
        <input type="text" id="search-input" placeholder="Search your knowledge base..." />
        <button id="search-button">Search</button>
    </div>
    <div id="search-results"></div>
</div>

<style>
    #charlibot-search {{
        max-width: 800px;
        margin: 0 auto;
        padding: 20px;
    }}
    
    .search-container {{
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
    }}
    
    #search-input {{
        flex: 1;
        padding: 12px;
        border: 2px solid {config.get("primaryColor", "#3b82f6")};
        border-radius: 8px;
        font-size: 16px;
    }}
    
    #search-button {{
        padding: 12px 24px;
        background-color: {config.get("primaryColor", "#3b82f6")};
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-size: 16px;
    }}
    
    #search-results {{
        display: none;
    }}
    
    .search-result {{
        padding: 16px;
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        margin-bottom: 12px;
        background-color: white;
    }}
    
    .search-result h3 {{
        margin: 0 0 8px 0;
        color: {config.get("textColor", "#1f2937")};
    }}
    
    .search-result p {{
        margin: 0;
        color: #6b7280;
        line-height: 1.5;
    }}
    
    {integration_settings.custom_css if integration_settings.custom_css else ""}
</style>

<script>
    window.CharliBot = window.CharliBot || {{}};
    window.CharliBot.config = {config};
    
    (function() {{
        var script = document.createElement('script');
        script.src = 'https://your-domain.com/search.js';
        script.async = true;
        document.head.appendChild(script);
    }})();
</script>

<!-- End CharliBot Search -->'''
    
    return search_code

@router.get("/settings", response_model=IntegrationSettingsResponse)
async def get_integration_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_integration_settings(current_user, db)
    
    return IntegrationSettingsResponse(
        widget_position=settings.widget_position,
        widget_size=settings.widget_size,
        allowed_domains=settings.allowed_domains or [],
        enable_branding=settings.enable_branding,
        custom_css=settings.custom_css
    )

@router.put("/settings", response_model=IntegrationSettingsResponse)
async def update_integration_settings(
    settings_update: IntegrationSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    settings = get_or_create_integration_settings(current_user, db)
    
    # Update fields that are provided
    if settings_update.widget_position is not None:
        if settings_update.widget_position not in ['bottom-right', 'bottom-left', 'top-right', 'top-left']:
            raise HTTPException(status_code=400, detail="Invalid widget position")
        settings.widget_position = settings_update.widget_position
    
    if settings_update.widget_size is not None:
        if settings_update.widget_size not in ['small', 'medium', 'large']:
            raise HTTPException(status_code=400, detail="Invalid widget size")
        settings.widget_size = settings_update.widget_size
    
    if settings_update.allowed_domains is not None:
        settings.allowed_domains = settings_update.allowed_domains
    
    if settings_update.enable_branding is not None:
        settings.enable_branding = settings_update.enable_branding
    
    if settings_update.custom_css is not None:
        settings.custom_css = settings_update.custom_css
    
    db.commit()
    db.refresh(settings)
    
    return IntegrationSettingsResponse(
        widget_position=settings.widget_position,
        widget_size=settings.widget_size,
        allowed_domains=settings.allowed_domains or [],
        enable_branding=settings.enable_branding,
        custom_css=settings.custom_css
    )

@router.get("/widget")
async def get_widget_code(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    code = generate_widget_code(current_user, db)
    return {"code": code}

@router.get("/webpage")
async def get_webpage_code(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    code = generate_webpage_code(current_user, db)
    return {"code": code}

@router.get("/search")
async def get_search_code(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    code = generate_search_code(current_user, db)
    return {"code": code}