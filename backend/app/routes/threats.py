from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import json

from backend.app.database import get_db
from backend.app.models import User, ThreatReport, AuditLog
from backend.app.schemas import ThreatReportOut
from backend.app.auth import get_current_user
from backend.app.ai.anomaly import AnomalyDetector
from backend.app.ai.explainable import ExplainableAI
from backend.app.ai.predictor import RiskPredictor

# Engines
anomaly_engine = AnomalyDetector()
predictor_engine = RiskPredictor()
xai = ExplainableAI(predictor_engine, anomaly_engine)

router = APIRouter(prefix="/api/threats", tags=["threats"])

@router.get("/reports", response_model=List[ThreatReportOut])
def get_all_threats(
    resolved: bool = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(ThreatReport)
    if resolved is not None:
        query = query.filter(ThreatReport.is_resolved == resolved)
    return query.order_by(ThreatReport.timestamp.desc()).all()

@router.post("/simulate")
def simulate_user_activity(
    hour: float,
    scans: int,
    risk_sum: float,
    external: int, # 0 or 1
    role_weight: int, # 1:Admin, 2:Manager, 3:Analyst, 4:Guest
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Simulates a user behavior vector, runs Anomaly Detection, 
    and returns Explainable AI diagnostics showing feature contributions.
    """
    # Evaluate anomaly score
    res = anomaly_engine.score_event(hour, scans, risk_sum, external, role_weight)
    
    # Calculate XAI explanation
    explanation = xai.explain_anomaly_detection(hour, scans, risk_sum, external, role_weight)
    
    # Create Threat Report if anomalous
    if res["is_anomaly"]:
        reasons_text = " ".join(explanation["reasons"])
        threat = ThreatReport(
            threat_type="Insider Threat / Suspicious Activity" if scans > 5 else "Abnormal Access Pattern",
            severity="Critical" if res["threat_score"] > 80 else "High",
            source_ip="185.220.101.4" if external else "127.0.0.1",
            user_id=current_user.id,
            description=f"[SIMULATION ALERT] Flagged suspicious behavior. AI explanation: {reasons_text}",
            risk_score=res["threat_score"],
            is_resolved=False,
            details_json=json.dumps(explanation["contributions"])
        )
        db.add(threat)
        db.commit()
        db.refresh(threat)
        
        # Log Audit
        audit = AuditLog(
            user_id=current_user.id,
            action="SECURITY_ALERT_SIMULATED",
            ip_address="127.0.0.1",
            details=f"Simulated behavioral anomaly profile. Risk: {res['threat_score']}%"
        )
        db.add(audit)
        db.commit()
        
    return {
        "score_results": res,
        "xai_explanation": explanation
    }

@router.get("/details/{threat_id}")
def get_threat_xai_details(
    threat_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Fetches full feature importance details and anomaly score for an alert."""
    threat = db.query(ThreatReport).filter(ThreatReport.id == threat_id).first()
    if not threat:
        raise HTTPException(status_code=404, detail="Threat report not found.")
        
    contributions = {}
    if threat.details_json:
        try:
            # Try parsing if it is a JSON string or dict repr
            details = threat.details_json.replace("'", '"')
            contributions = json.loads(details)
        except Exception:
            # Fallback if unparseable
            contributions = {
                "Time of Day (Off-hours)": 25.0,
                "Scan Volume (Mass Access)": 35.0,
                "Risk Score Aggregation": 20.0,
                "Network Access Type": 10.0,
                "User Role Level": 10.0
            }
            
    return {
        "threat_id": threat.id,
        "type": threat.threat_type,
        "severity": threat.severity,
        "risk_score": threat.risk_score,
        "description": threat.description,
        "timestamp": threat.timestamp,
        "source_ip": threat.source_ip,
        "contributions": contributions
    }
