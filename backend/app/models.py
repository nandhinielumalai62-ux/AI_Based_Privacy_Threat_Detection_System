from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from backend.app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="analyst")  # admin, analyst
    status = Column(String, default="active")  # active, suspended
    created_at = Column(DateTime, default=datetime.utcnow)

    uploads = relationship("Upload", back_populates="uploader")
    audit_logs = relationship("AuditLog", back_populates="user")
    threat_reports = relationship("ThreatReport", back_populates="user")


class Upload(Base):
    __tablename__ = "uploads"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    file_type = Column(String, nullable=False)  # pdf, docx, txt, png, etc.
    file_size = Column(Integer, nullable=False)
    file_path = Column(String, nullable=False)
    risk_score = Column(Float, default=0.0)
    leak_count = Column(Integer, default=0)
    status = Column(String, default="scanned")  # scanned, protected
    uploaded_by = Column(Integer, ForeignKey("users.id"))
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    uploader = relationship("User", back_populates="uploads")
    leaks = relationship("Leak", back_populates="upload", cascade="all, delete-orphan")


class Leak(Base):
    __tablename__ = "leaks"

    id = Column(Integer, primary_key=True, index=True)
    upload_id = Column(Integer, ForeignKey("uploads.id"), nullable=False)
    leak_type = Column(String, nullable=False)  # Email, Phone, SSN, Credit Card, Name, etc.
    risk_level = Column(String, nullable=False)  # Low, Medium, High, Critical
    location = Column(String, nullable=True)  # Line number, paragraph, or coordinate
    confidence = Column(Float, default=1.0)
    original_content = Column(Text, nullable=False)
    content_masked = Column(Text, nullable=False)
    explanation = Column(Text, nullable=True)

    upload = relationship("Upload", back_populates="leaks")


class ThreatReport(Base):
    __tablename__ = "threat_reports"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    threat_type = Column(String, nullable=False)  # Data Leakage, Insider Threat, Abnormal Access Pattern, Suspicious Behavior
    severity = Column(String, nullable=False)  # Low, Medium, High, Critical
    source_ip = Column(String, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    description = Column(Text, nullable=False)
    risk_score = Column(Float, nullable=False)
    is_resolved = Column(Boolean, default=False)
    details_json = Column(Text, nullable=True)  # Store feature values that caused anomaly

    user = relationship("User", back_populates="threat_reports")


class RiskHistory(Base):
    __tablename__ = "risk_history"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(DateTime, default=datetime.utcnow)
    average_risk_score = Column(Float, nullable=False)
    threat_count = Column(Integer, default=0)
    data_leak_count = Column(Integer, default=0)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False)  # e.g., "USER_LOGIN", "FILE_UPLOAD", "FILE_REDACTED", "ADMIN_SETTING_CHANGED"
    ip_address = Column(String, nullable=False)
    details = Column(Text, nullable=True)

    user = relationship("User", back_populates="audit_logs")
