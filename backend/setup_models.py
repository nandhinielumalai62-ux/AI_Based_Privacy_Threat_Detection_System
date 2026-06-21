import os
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

# Add parent of backend (project root) to path to import database and models
BASE_DIR = Path(__file__).resolve().parent
sys.path.append(str(BASE_DIR.parent))


def setup_nlp():
    print("[+] Setting up NLP models...")
    try:
        import spacy
        print("[+] spaCy is already installed.")
    except ImportError:
        print("[*] Installing spaCy package...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "spacy"])
        import spacy

    # Download en_core_web_sm if not present
    try:
        spacy.load("en_core_web_sm")
        print("[+] 'en_core_web_sm' is already downloaded.")
    except Exception:
        print("[*] Downloading 'en_core_web_sm' NLP model...")
        subprocess.check_call([sys.executable, "-m", "spacy", "download", "en_core_web_sm"])
        print("[+] spaCy NLP model installed successfully.")

def seed_database():
    print("[+] Seeding database with realistic SOC data...")
    from backend.app.database import engine, Base, SessionLocal
    from backend.app.models import User, Upload, Leak, ThreatReport, AuditLog, RiskHistory
    from backend.app.auth import get_password_hash

    # Create tables
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Check if admin already exists
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            # Create default Admin and Analysts
            admin_pwd = get_password_hash("admin123")
            analyst_pwd = get_password_hash("analyst123")
            
            admin = User(
                username="admin",
                email="admin@cyberguard-soc.com",
                password_hash=admin_pwd,
                role="admin",
                status="active"
            )
            analyst = User(
                username="analyst_smith",
                email="j.smith@cyberguard-soc.com",
                password_hash=analyst_pwd,
                role="analyst",
                status="active"
            )
            
            db.add(admin)
            db.add(analyst)
            db.commit()
            print("[+] Seeded Admin ('admin' / 'admin123') and Analyst ('analyst_smith' / 'analyst123') users.")
        
        # Check if RiskHistory is empty
        if db.query(RiskHistory).count() == 0:
            today = datetime.utcnow()
            for i in reversed(range(10)):
                date = today - timedelta(days=i)
                # Create a wave-like risk trend
                history = RiskHistory(
                    date=date,
                    average_risk_score=float(round(35 + (i % 3) * 15 + (i % 2) * 8 + (i * 1.5), 1)),
                    threat_count=int(max(0, (i % 4) + (i % 3) - 1)),
                    data_leak_count=int(12 + i * 2 + (i % 3) * 4)
                )
                db.add(history)
            print("[+] Seeded 10 days of historical SOC risk trends.")

        # Check if ThreatReports is empty
        if db.query(ThreatReport).count() == 0:
            reports = [
                ThreatReport(
                    timestamp=datetime.utcnow() - timedelta(hours=2),
                    threat_type="Insider Threat / Suspicious Activity",
                    severity="Critical",
                    source_ip="185.220.101.4", # Tor exit node
                    user_id=2, # Smith
                    description="User 'analyst_smith' executed a mass scan download sequence, parsing 14 financial tables containing PII outside standard shift hours (02:14 AM).",
                    risk_score=94.5,
                    is_resolved=False,
                    details_json='{"Time of Day (Off-hours)": 45.0, "Scan Volume (Mass Access)": 30.0, "Risk Score Aggregation": 15.0, "Network Access Type": 10.0, "User Role Level": 0.0}'
                ),
                ThreatReport(
                    timestamp=datetime.utcnow() - timedelta(hours=14),
                    threat_type="Abnormal Access Pattern",
                    severity="High",
                    source_ip="85.203.45.12", # External IP
                    user_id=2,
                    description="Suspicious API credentials access. Multi-factor validation failed on external connection from cloud network endpoint.",
                    risk_score=72.0,
                    is_resolved=False,
                    details_json='{"Time of Day (Off-hours)": 10.0, "Scan Volume (Mass Access)": 15.0, "Risk Score Aggregation": 20.0, "Network Access Type": 40.0, "User Role Level": 15.0}'
                ),
                ThreatReport(
                    timestamp=datetime.utcnow() - timedelta(days=2),
                    threat_type="Data Leakage Prevention Alert",
                    severity="Medium",
                    source_ip="10.0.12.44",
                    user_id=1, # Admin
                    description="Sensitive HR roster containing SSN patterns uploaded without matching masking policies.",
                    risk_score=45.0,
                    is_resolved=True,
                    details_json='{"Time of Day (Off-hours)": 0.0, "Scan Volume (Mass Access)": 10.0, "Risk Score Aggregation": 80.0, "Network Access Type": 0.0, "User Role Level": 10.0}'
                )
            ]
            for r in reports:
                db.add(r)
            print("[+] Seeded model threat reports.")

        # Seed uploads and leaks if empty
        if db.query(Upload).count() == 0:
            # Create a mock upload file path
            storage_dir = Path(__file__).resolve().parent / "storage"
            os.makedirs(storage_dir, exist_ok=True)
            mock_file = storage_dir / "confidential_financials.txt"
            
            with open(mock_file, "w", encoding="utf-8") as f:
                f.write("Account Statement: John Smith, Card: 4532123456789876, Email: john.smith@outlook.com, SSN: 000-12-3456")

            mock_upload = Upload(
                filename="confidential_financials.txt",
                file_type="txt",
                file_size=mock_file.stat().st_size,
                file_path=str(mock_file),
                risk_score=85.0,
                leak_count=3,
                status="scanned",
                uploaded_by=2, # Smith
                uploaded_at=datetime.utcnow() - timedelta(hours=2)
            )
            db.add(mock_upload)
            db.commit()
            db.refresh(mock_upload)

            # Seed leaks
            leaks = [
                Leak(
                    upload_id=mock_upload.id,
                    leak_type="Credit Card",
                    risk_level="Critical",
                    location="Line 1: ... Card: 4532123456789876 ...",
                    confidence=0.98,
                    original_content="4532123456789876",
                    content_masked="**** **** **** 9876",
                    explanation="Exposed credit card details violating Payment Card Industry standards (PCI-DSS)."
                ),
                Leak(
                    upload_id=mock_upload.id,
                    leak_type="Email",
                    risk_level="Medium",
                    location="Line 1: ... Email: john.smith@outlook.com ...",
                    confidence=0.95,
                    original_content="john.smith@outlook.com",
                    content_masked="j********h@outlook.com",
                    explanation="Exposed personal identifier email address."
                ),
                Leak(
                    upload_id=mock_upload.id,
                    leak_type="US SSN",
                    risk_level="Critical",
                    location="Line 1: ... SSN: 000-12-3456 ...",
                    confidence=0.98,
                    original_content="000-12-3456",
                    content_masked="***-**-3456",
                    explanation="Exposed Social Security Number violating HIPAA/PII compliance laws."
                )
            ]
            for l in leaks:
                db.add(l)
                
            # Seed audit logs
            audits = [
                AuditLog(
                    timestamp=datetime.utcnow() - timedelta(hours=2, minutes=5),
                    user_id=2,
                    action="USER_LOGIN",
                    ip_address="185.220.101.4",
                    details="Analyst Smith logged in from remote VPN router."
                ),
                AuditLog(
                    timestamp=datetime.utcnow() - timedelta(hours=2),
                    user_id=2,
                    action="FILE_UPLOAD",
                    ip_address="185.220.101.4",
                    details="Uploaded document 'confidential_financials.txt' for vulnerability scanning."
                )
            ]
            for a in audits:
                db.add(a)
                
            db.commit()
            print("[+] Seeded mock uploads, leaks, and matching audit logs.")
            
        print("[+] System Database successfully initialized and seeded.")
    except Exception as e:
        db.rollback()
        print(f"[-] Database seeding failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    setup_nlp()
    seed_database()
