from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import User, AuditLog
from backend.app.schemas import RiskPredictionInput, RiskPredictionOutput
from backend.app.auth import get_current_user
from backend.app.ai.predictor import RiskPredictor
from backend.app.ai.anomaly import AnomalyDetector
from backend.app.ai.explainable import ExplainableAI

# Initialize engines
anomaly_engine = AnomalyDetector()
predictor_engine = RiskPredictor()
xai = ExplainableAI(predictor_engine, anomaly_engine)

router = APIRouter(prefix="/api/predictions", tags=["predictions"])

@router.post("/analyze", response_model=RiskPredictionOutput)
def analyze_risk_profile(
    payload: RiskPredictionInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Runs Random Forest risk predictor on input sandbox attributes.
    Applies Explainable AI (XAI) to isolate specific factor importances.
    """
    # 1. Run predictor
    res = predictor_engine.predict_risk(
        data_type=payload.data_type,
        exposure_freq=payload.exposure_frequency,
        privilege=payload.user_privileges,
        access_freq=payload.access_frequency,
        channel=payload.sharing_channel
    )
    
    # 2. Get XAI explanation
    explanation = xai.explain_risk_prediction(res)
    
    # 3. Log Audit
    audit = AuditLog(
        user_id=current_user.id,
        action="RISK_PREDICTION_RUN",
        ip_address="127.0.0.1",
        details=f"Ran AI Risk Predictor Sandbox. Predicted score: {res['risk_score']}% (Category: {res['risk_category']})"
    )
    db.add(audit)
    db.commit()
    
    return {
        "risk_score": res["risk_score"],
        "risk_category": res["risk_category"],
        "prediction_summary": explanation["reasoning_statement"] + " " + res["prediction_summary"],
        "feature_importance": explanation["local_contributions"], # Maps to UI charts
        "recommendations": res["recommendations"]
    }
