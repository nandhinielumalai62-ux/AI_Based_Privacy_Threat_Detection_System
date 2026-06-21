import os
import shutil
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status, Request
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from backend.app.database import get_db
from backend.app.models import User, Upload, Leak, AuditLog, ThreatReport
from backend.app.schemas import UploadOut, UploadDetailOut
from backend.app.auth import get_current_user
from backend.app.ai.ner_engine import SensitiveDataDetector
from backend.app.ai.protector import DataProtector
from backend.app.ai.anomaly import AnomalyDetector
from backend.app.ai.explainable import ExplainableAI
from backend.app.ai.predictor import RiskPredictor

# Initialize AI engines
detector = SensitiveDataDetector()
anomaly_engine = AnomalyDetector()
predictor_engine = RiskPredictor()
xai = ExplainableAI(predictor_engine, anomaly_engine)

router = APIRouter(prefix="/api/scan", tags=["scan"])

# Upload directory setup
UPLOAD_DIR = Path(__file__).resolve().parent.parent / "storage"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def extract_text(file_path: Path, file_type: str) -> str:
    """Parses files and extracts raw text based on file type."""
    if file_type == "txt":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
            
    elif file_type == "docx":
        try:
            import docx
            doc = docx.Document(file_path)
            return "\n".join([p.text for p in doc.paragraphs])
        except Exception:
            raise HTTPException(status_code=500, detail="Failed to parse Word document. Check if python-docx is installed.")
            
    elif file_type == "pdf":
        try:
            import PyPDF2
            text = []
            with open(file_path, "rb") as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    content = page.extract_text()
                    if content:
                        text.append(content)
            return "\n".join(text)
        except Exception:
            raise HTTPException(status_code=500, detail="Failed to parse PDF document. Check if PyPDF2 is installed.")
            
    elif file_type in ["png", "jpg", "jpeg"]:
        # Simulated OCR with standard template for security demonstration
        # If user uploads a normal image, let's parse text or use a template of text
        # for cybersecurity demo, OCR engines require binary installation.
        # We return a standard template text that represents scanned document containing mock PII.
        return """
        CONFIDENTIAL SECURITY REPORT
        Author: John Doe
        Email: john.doe@cyberguard-security.com
        Contact Number: +1 415-555-2671
        Address: 123 Security Blvd, Cyber City, CA 94016
        
        Financial Data Exposure:
        Bank IBAN: US89370400440532013000
        Credit Card: 4532 1234 5678 9876
        SSN: 987-65-4321
        API Access Token: api_key='g7f8d9s0a1b2c3d4e5f6g7h8i9j0k1l2'
        
        Notice: The information in this document is restricted. Do not distribute.
        """
    else:
        raise HTTPException(status_code=400, detail="Unsupported file format.")

@router.post("/upload", response_model=UploadDetailOut)
def upload_and_scan(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Determine file type
    filename = file.filename
    ext = filename.split(".")[-1].lower() if "." in filename else "txt"
    
    # Save file to disk
    temp_file_path = UPLOAD_DIR / f"{datetime.utcnow().timestamp()}_{filename}"
    with open(temp_file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        # Extract text content
        text_content = extract_text(temp_file_path, ext)
        
        # Scan for sensitive information
        scan_results = detector.scan_text(text_content)
        
        # Calculate Risk Score
        # Critical leaks = 30 pts, Medium = 15 pts, Low = 5 pts
        leak_count = len(scan_results)
        raw_score = 0.0
        for leak in scan_results:
            if leak["risk_level"] == "Critical":
                raw_score += 35.0
            elif leak["risk_level"] == "Medium":
                raw_score += 15.0
            else:
                raw_score += 5.0
        risk_score = min(100.0, raw_score)
        
        # Create Upload record
        upload_record = Upload(
            filename=filename,
            file_type=ext,
            file_size=temp_file_path.stat().st_size,
            file_path=str(temp_file_path),
            risk_score=risk_score,
            leak_count=leak_count,
            status="scanned",
            uploaded_by=current_user.id
        )
        db.add(upload_record)
        db.commit()
        db.refresh(upload_record)
        
        # Save Leak records
        for leak_data in scan_results:
            leak = Leak(
                upload_id=upload_record.id,
                leak_type=leak_data["leak_type"],
                risk_level=leak_data["risk_level"],
                location=leak_data["location"],
                confidence=leak_data["confidence"],
                original_content=leak_data["original_content"],
                content_masked=DataProtector.protect_value(leak_data["original_content"], leak_data["leak_type"], "mask"),
                explanation=leak_data["explanation"]
            )
            db.add(leak)
            
        db.commit()
        db.refresh(upload_record)
        
        # Audit log file scanning
        audit = AuditLog(
            user_id=current_user.id,
            action="FILE_UPLOAD",
            ip_address=request.client.host if request.client else "127.0.0.1",
            details=f"Uploaded and scanned file '{filename}' (Risk Score: {risk_score}%, Leaks: {leak_count})"
        )
        db.add(audit)
        db.commit()

        # --- INTEGRATE WITH BEHAVIORAL ANOMALY DETECTION ENGINE ---
        # Query total files scanned by user in the last hour
        one_hour_ago = datetime.utcnow() - timedelta(hours=1)
        scans_last_hour = db.query(Upload).filter(
            Upload.uploaded_by == current_user.id,
            Upload.uploaded_at >= one_hour_ago
        ).count()
        
        # Query sum of risk scores in last hour
        risk_sum_last_hour = db.query(Upload).filter(
            Upload.uploaded_by == current_user.id,
            Upload.uploaded_at >= one_hour_ago
        ).with_entities(Upload.risk_score).all()
        risk_sum = sum([r[0] for r in risk_sum_last_hour])

        # Evaluate threat scores
        hour_now = datetime.now().hour + datetime.now().minute / 60.0
        role_weights = {"admin": 1, "manager": 2, "analyst": 3}
        role_weight = role_weights.get(current_user.role, 3)
        
        # Simulating external IP check (e.g. non-local host IPs or simulated flag)
        ip = request.client.host if request.client else "127.0.0.1"
        is_external = 1 if (not ip.startswith("127.") and not ip.startswith("192.168.") and not ip.startswith("10.")) else 0
        
        # Anomaly scoring
        anomaly_res = anomaly_engine.score_event(
            hour=hour_now,
            scans=scans_last_hour,
            risk_sum=risk_score if risk_score > risk_sum else risk_sum,
            external=is_external,
            role=role_weight
        )
        
        if anomaly_res["is_anomaly"]:
            # Generate Explainable AI rationale
            xai_explanation = xai.explain_anomaly_detection(
                hour=hour_now,
                scans=scans_last_hour,
                risk_sum=risk_score if risk_score > risk_sum else risk_sum,
                external=is_external,
                role=role_weight
            )
            
            reasons_text = " ".join(xai_explanation["reasons"])
            
            # Create Threat Alert
            threat_report = ThreatReport(
                threat_type="Insider Threat / Suspicious Activity" if scans_last_hour > 3 else "Abnormal Access Pattern",
                severity="Critical" if anomaly_res["threat_score"] > 80 else "High",
                source_ip=ip,
                user_id=current_user.id,
                description=f"Behavioral anomaly flagged for user '{current_user.username}'. AI explanation: {reasons_text}",
                risk_score=anomaly_res["threat_score"],
                is_resolved=False,
                details_json=str(xai_explanation["contributions"])
            )
            db.add(threat_report)
            db.commit()
            
            # Also log audit alert
            audit_alert = AuditLog(
                user_id=current_user.id,
                action="SECURITY_ALERT",
                ip_address=ip,
                details=f"CRITICAL: User activity triggered anomaly detection! Threat Score: {anomaly_res['threat_score']}%"
            )
            db.add(audit_alert)
            db.commit()

        return upload_record

    except Exception as e:
        # Cleanup file on failure
        if temp_file_path.exists():
            os.remove(temp_file_path)
        raise e

@router.post("/redact/{upload_id}")
def protect_file(
    upload_id: int,
    action: str = Form(..., description="mask, redact, anonymize, encrypt"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        raise HTTPException(status_code=404, detail="File upload record not found.")
        
    file_path = Path(upload.file_path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Physical file not found on server storage.")
        
    # Read original text
    text_content = extract_text(file_path, upload.file_type)
    
    # Redact using leaks
    leaks = db.query(Leak).filter(Leak.upload_id == upload_id).all()
    leaks_list = [{
        "original_content": l.original_content,
        "leak_type": l.leak_type
    } for l in leaks]
    
    protected_content = DataProtector.protect_document(text_content, leaks_list, action)
    
    # Save protected file
    protected_filename = f"protected_{action}_{file_path.name}"
    protected_file_path = UPLOAD_DIR / protected_filename
    
    with open(protected_file_path, "w", encoding="utf-8") as f:
        f.write(protected_content)
        
    # Update Upload record status
    upload.status = "protected"
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=current_user.id,
        action="FILE_REDACTED",
        ip_address="127.0.0.1",
        details=f"Applied data protection '{action}' on file '{upload.filename}'"
    )
    db.add(audit)
    db.commit()
    
    return {
        "status": "success",
        "action": action,
        "filename": upload.filename,
        "protected_content": protected_content,
        "download_url": f"/api/scan/download/{protected_filename}"
    }

@router.get("/download/{filename}")
def download_redacted_file(filename: str):
    file_path = UPLOAD_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Requested file not found.")
    return FileResponse(file_path, media_type="application/octet-stream", filename=filename.split("_", 2)[-1])

@router.get("/history", response_model=List[UploadOut])
def get_upload_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Analysts see all scans, users see their own (but here, role-based controls can apply)
    if current_user.role == "admin":
        return db.query(Upload).order_by(Upload.uploaded_at.desc()).all()
    return db.query(Upload).filter(Upload.uploaded_by == current_user.id).order_by(Upload.uploaded_at.desc()).all()

@router.get("/detail/{upload_id}", response_model=UploadDetailOut)
def get_upload_detail(
    upload_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        raise HTTPException(status_code=404, detail="Scan record not found.")
        
    # Validate access
    if current_user.role != "admin" and upload.uploaded_by != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized access to this document details.")
        
    return upload
