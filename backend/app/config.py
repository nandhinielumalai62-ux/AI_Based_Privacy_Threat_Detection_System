import os
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
DB_FILE = BASE_DIR / "privacy_guard.db"

# JWT configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "cybersecurity-platform-super-secret-key-1234567890")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 1 day

# Database URL
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DB_FILE}")

# System thresholds
RISK_THRESHOLD_HIGH = 70.0
RISK_THRESHOLD_MEDIUM = 40.0

# Anomaly Thresholds
ANOMALY_THRESHOLD = -0.15  # Isolation Forest anomaly score threshold
