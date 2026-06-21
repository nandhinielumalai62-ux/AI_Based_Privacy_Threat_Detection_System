from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import List, Optional

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None


# User Schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserOut(UserBase):
    id: int
    role: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# Leak Schemas
class LeakBase(BaseModel):
    leak_type: str
    risk_level: str
    location: Optional[str] = None
    confidence: float
    content_masked: str
    explanation: Optional[str] = None

class LeakOut(LeakBase):
    id: int
    upload_id: int
    original_content: str

    class Config:
        from_attributes = True


# Upload Schemas
class UploadOut(BaseModel):
    id: int
    filename: str
    file_type: str
    file_size: int
    risk_score: float
    leak_count: int
    status: str
    uploaded_at: datetime
    uploaded_by: int

    class Config:
        from_attributes = True

class UploadDetailOut(UploadOut):
    leaks: List[LeakOut] = []

    class Config:
        from_attributes = True


# Threat Report Schemas
class ThreatReportBase(BaseModel):
    threat_type: str
    severity: str
    source_ip: str
    description: str
    risk_score: float
    details_json: Optional[str] = None

class ThreatReportOut(ThreatReportBase):
    id: int
    timestamp: datetime
    user_id: Optional[int] = None
    is_resolved: bool

    class Config:
        from_attributes = True


# Risk Prediction Schemas (for AI prediction sandbox)
class RiskPredictionInput(BaseModel):
    data_type: str = Field(..., description="e.g. Financial, Health, PII, Internal, Public")
    exposure_frequency: int = Field(..., ge=1, le=100, description="1-100 scale of sharing frequency")
    user_privileges: str = Field(..., description="Admin, Manager, Analyst, Guest")
    access_frequency: int = Field(..., ge=1, le=100, description="1-100 scale of access rate")
    sharing_channel: str = Field(..., description="External Email, Slack/Teams, Cloud Storage, Internal Network")

class RiskPredictionOutput(BaseModel):
    risk_score: float
    risk_category: str
    prediction_summary: str
    feature_importance: dict
    recommendations: List[str]


# Chatbot Schemas
class ChatInput(BaseModel):
    message: str
    context_upload_id: Optional[int] = None

class ChatOutput(BaseModel):
    reply: str
    timestamp: datetime
    detected_intent: str


# Audit Log Schema
class AuditLogOut(BaseModel):
    id: int
    timestamp: datetime
    user_id: Optional[int] = None
    action: str
    ip_address: str
    details: Optional[str] = None

    class Config:
        from_attributes = True
