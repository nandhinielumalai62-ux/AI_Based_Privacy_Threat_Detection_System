import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
import pickle
import os
from pathlib import Path
from backend.app.config import ANOMALY_THRESHOLD

MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODEL_DIR / "isolation_forest.pkl"

class AnomalyDetector:
    def __init__(self):
        # Create model directory if it doesn't exist
        os.makedirs(MODEL_DIR, exist_ok=True)
        self.model = None
        self.load_or_train_model()

    def generate_synthetic_data(self) -> pd.DataFrame:
        """Generates synthetic baseline logs for training."""
        np.random.seed(42)
        n_normal = 250
        n_anomalous = 15

        # Normal logs: work hours (9am to 6pm), low scan counts (1-4), low risk sum (5-30), mostly internal access (0), lower role weights
        normal_hours = np.random.uniform(9, 18, n_normal)
        normal_scans = np.random.randint(1, 5, n_normal)
        normal_risk = np.random.uniform(5, 40, n_normal)
        normal_external = np.random.choice([0, 1], size=n_normal, p=[0.9, 0.1])
        normal_role = np.random.choice([1, 2, 3], size=n_normal, p=[0.2, 0.5, 0.3]) # 1:Admin, 2:Manager, 3:Analyst

        # Anomalous logs: night hours (11pm to 5am), high scans (10-40), high risk sums (100-500), mostly external access (1), guest/unusual roles (4)
        anom_hours = np.random.choice(list(np.arange(0, 5)) + list(np.arange(22, 24)), n_anomalous)
        anom_scans = np.random.randint(12, 45, n_anomalous)
        anom_risk = np.random.uniform(150, 480, n_anomalous)
        anom_external = np.random.choice([0, 1], size=n_anomalous, p=[0.1, 0.9])

        anom_role = np.random.choice([3, 4], size=n_anomalous, p=[0.3, 0.7]) # Analyst, Guest

        # Combine
        hours = np.concatenate([normal_hours, anom_hours])
        scans = np.concatenate([normal_scans, anom_scans])
        risk = np.concatenate([normal_risk, anom_risk])
        external = np.concatenate([normal_external, anom_external])
        role = np.concatenate([normal_role, anom_role])

        df = pd.DataFrame({
            "hour_of_day": hours,
            "files_scanned_1h": scans,
            "risk_score_sum": risk,
            "external_access": external,
            "user_role_weight": role
        })
        return df

    def train(self):
        """Trains the Isolation Forest model on synthetic baseline data."""
        df = self.generate_synthetic_data()
        
        # Fit model
        # contamination is the proportion of outliers in the data set
        self.model = IsolationForest(
            n_estimators=100, 
            max_samples='auto', 
            contamination=0.08, 
            random_state=42
        )
        self.model.fit(df)

        # Save model
        with open(MODEL_PATH, "wb") as f:
            pickle.dump(self.model, f)
        print("[INFO] Isolation Forest anomaly detection model trained and saved.")

    def load_or_train_model(self):
        """Loads model from disk if it exists, otherwise trains a new one."""
        if MODEL_PATH.exists():
            try:
                with open(MODEL_PATH, "rb") as f:
                    self.model = pickle.load(f)
            except Exception:
                self.train()
        else:
            self.train()

    def score_event(self, hour: float, scans: int, risk_sum: float, external: int, role: int) -> dict:
        """
        Scores a single action event and determines if it is anomalous.
        Returns:
            anomaly_score (float): score between -0.5 and 0.5 (negative is anomalous)
            is_anomaly (bool): True if flagged as outlier
            confidence (float): confidence percentage of detection
        """
        if not self.model:
            self.load_or_train_model()

        # Format input feature vector
        features = np.array([[hour, scans, risk_sum, external, role]])
        
        # Calculate anomaly score (decision_function returns values where negative is anomalous)
        score = self.model.decision_function(features)[0]
        prediction = self.model.predict(features)[0] # -1 for anomaly, 1 for normal

        is_anomaly = (score < ANOMALY_THRESHOLD) or (prediction == -1)
        
        # Scale score to a user-friendly percentage threat metric (0 to 100%)
        # Normal score (0.15) maps to low risk, anomalous (-0.2) maps to high risk.
        threat_score = max(0.0, min(100.0, (0.2 - score) * 200))
        
        return {
            "anomaly_score": float(score),
            "threat_score": float(threat_score),
            "is_anomaly": bool(is_anomaly),
            "confidence": float(abs(score) / 0.5) * 100.0 if score < 0 else (1 - score) * 100.0
        }
