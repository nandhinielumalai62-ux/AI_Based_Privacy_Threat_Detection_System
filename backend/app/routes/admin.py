from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from backend.app.database import get_db
from backend.app.models import User, AuditLog, Upload, Leak, ThreatReport
from backend.app.schemas import UserOut, AuditLogOut
from backend.app.auth import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/users", response_model=List[UserOut])
def list_users(
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Admin-only endpoint to list all system users."""
    return db.query(User).order_by(User.id.asc()).all()

@router.post("/users/role/{user_id}")
def update_user_role(
    user_id: int,
    role: str, # admin, analyst
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    if role not in ["admin", "analyst"]:
        raise HTTPException(status_code=400, detail="Invalid role type.")
        
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
        
    # Prevent self-demotion
    if user.id == admin_user.id:
        raise HTTPException(status_code=400, detail="Admins cannot change their own roles.")
        
    user.role = role
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=admin_user.id,
        action="ADMIN_USER_ROLE_CHANGE",
        ip_address="127.0.0.1",
        details=f"Changed user '{user.username}' role to '{role}'"
    )
    db.add(audit)
    db.commit()
    
    return {"status": "success", "message": f"Updated {user.username} role to {role}."}

@router.post("/users/status/{user_id}")
def update_user_status(
    user_id: int,
    status: str, # active, suspended
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    if status not in ["active", "suspended"]:
        raise HTTPException(status_code=400, detail="Invalid status type.")
        
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
        
    # Prevent self-suspension
    if user.id == admin_user.id:
        raise HTTPException(status_code=400, detail="Admins cannot suspend themselves.")
        
    user.status = status
    db.commit()
    
    # Audit log
    audit = AuditLog(
        user_id=admin_user.id,
        action="ADMIN_USER_STATUS_CHANGE",
        ip_address="127.0.0.1",
        details=f"Changed user '{user.username}' status to '{status}'"
    )
    db.add(audit)
    db.commit()
    
    return {"status": "success", "message": f"Updated {user.username} status to {status}."}

@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_admin_audit_logs(
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Retrieve full system-wide audit trail."""
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()

@router.post("/reset-system")
def reset_database_system(
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Clears uploaded files and alerts to restore demo baseline."""
    # Delete leaks, uploads, threats, and audits (except register/admin actions)
    db.query(Leak).delete()
    db.query(Upload).delete()
    db.query(ThreatReport).delete()
    db.query(AuditLog).filter(AuditLog.action != "USER_REGISTER").delete()
    db.commit()
    
    # Log reset action
    audit = AuditLog(
        user_id=admin_user.id,
        action="SYSTEM_RESET",
        ip_address="127.0.0.1",
        details="System database was cleared and reset to baseline by Administrator"
    )
    db.add(audit)
    db.commit()
    
    return {"status": "success", "message": "All document uploads, threat logs, and audit histories have been cleared."}
