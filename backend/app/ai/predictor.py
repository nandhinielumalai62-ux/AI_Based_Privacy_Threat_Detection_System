import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
import pickle
import os
from pathlib import Path

MODEL_DIR = Path(__file__).resolve().parent / "models"
PREDICTOR_PATH = MODEL_DIR / "random_forest_predictor.pkl"

class RiskPredictor:
    def __init__(self):
        os.makedirs(MODEL_DIR, exist_ok=True)
        self.model = None
        self.load_or_train_model()

    def generate_synthetic_data(self) -> pd.DataFrame:
        """Generates synthetic dataset representing risk indicators and breach metrics."""
        np.random.seed(101)
        n_samples = 500

        # Features
        data_weights = np.random.choice([0, 1, 2, 3, 4], size=n_samples) # Public, Internal, PII, Health, Financial
        exposure_freq = np.random.randint(1, 101, size=n_samples) # 1 to 100
        privilege_weights = np.random.choice([0.1, 0.3, 0.6, 1.0], size=n_samples) # Admin, Manager, Analyst, Guest
        access_freq = np.random.randint(1, 101, size=n_samples) # 1 to 100
        channel_weights = np.random.choice([1, 2, 3, 4], size=n_samples) # Internal, Teams/Slack, Cloud, External Email

        # Calculate a deterministic risk formula with some added gaussian noise
        # This gives the model a clear mathematical relationship to learn
        base_risk = (
            data_weights * 12.0 + 
            exposure_freq * 0.25 + 
            privilege_weights * 12.0 + 
            access_freq * 0.15 + 
            channel_weights * 6.0
        )
        # Normalize between 0 and 100
        noise = np.random.normal(0, 3, n_samples)
        risk_scores = np.clip((base_risk / 90.0) * 100.0 + noise, 0.0, 100.0)

        df = pd.DataFrame({
            "data_weight": data_weights,
            "exposure_freq": exposure_freq,
            "privilege_weight": privilege_weights,
            "access_freq": access_freq,
            "channel_weight": channel_weights,
            "risk_score": risk_scores
        })
        return df

    def train(self):
        """Trains the Random Forest model on risk vectors."""
        df = self.generate_synthetic_data()
        X = df.drop(columns=["risk_score"])
        y = df["risk_score"]

        self.model = RandomForestRegressor(n_estimators=100, max_depth=8, random_state=42)
        self.model.fit(X, y)

        with open(PREDICTOR_PATH, "wb") as f:
            pickle.dump(self.model, f)
        print("[INFO] Random Forest risk prediction model trained and saved.")

    def load_or_train_model(self):
        """Loads the predictor from disk or trains a new one."""
        if PREDICTOR_PATH.exists():
            try:
                with open(PREDICTOR_PATH, "rb") as f:
                    self.model = pickle.load(f)
            except Exception:
                self.train()
        else:
            self.train()

    def predict_risk(self, data_type: str, exposure_freq: int, privilege: str, access_freq: int, channel: str) -> dict:
        """
        Predicts breach risk using trained Random Forest model.
        """
        # Map categories to weights
        data_type_map = {"Public": 0, "Internal": 1, "PII": 2, "Health": 3, "Financial": 4}
        privilege_map = {"Admin": 0.1, "Manager": 0.3, "Analyst": 0.6, "Guest": 1.0}
        channel_map = {"Internal Network": 1, "Slack/Teams": 2, "Cloud Storage": 3, "External Email": 4}

        data_weight = data_type_map.get(data_type, 1)
        privilege_weight = privilege_map.get(privilege, 0.6)
        channel_weight = channel_map.get(channel, 2)

        if not self.model:
            self.load_or_train_model()

        # Feature vector
        features = np.array([[data_weight, exposure_freq, privilege_weight, access_freq, channel_weight]])
        
        # Predict risk score
        risk_score = float(self.model.predict(features)[0])
        risk_score = max(0.0, min(100.0, risk_score))

        # Categorize risk score
        if risk_score >= 80:
            category = "Critical"
            summary = "Extreme likelihood of data breach. Sensitive asset is highly exposed via unsecure channels."
        elif risk_score >= 60:
            category = "High"
            summary = "Elevated risk profile. High access rate of proprietary data shared outside core networks."
        elif risk_score >= 35:
            category = "Medium"
            summary = "Moderate risk exposure. Standard business flow, but requires audit monitoring."
        else:
            category = "Low"
            summary = "Negligible risk. Low-value asset with restricted access in protected boundaries."

        # Base recommendations
        recommendations = []
        if data_weight >= 3:
            recommendations.append("Apply automated cryptographic tokenization/redaction to this asset immediately.")
        if exposure_freq > 60:
            recommendations.append("Limit sharing privileges or implement strict access timeouts.")
        if channel == "External Email":
            recommendations.append("Restrict sharing via public SMTP servers. Encrypt attachments or use secure SFTP.")
        if privilege == "Guest" or privilege == "Analyst":
            if data_weight >= 2:
                recommendations.append("Enforce multi-factor authentication (MFA) and request admin sign-off for guest access.")
        
        if not recommendations:
            recommendations.append("No critical action required. Continue standard logging auditing.")

        return {
            "risk_score": round(risk_score, 1),
            "risk_category": category,
            "prediction_summary": summary,
            "recommendations": recommendations,
            # Pass details for Explainable AI
            "raw_features": {
                "data_weight": data_weight,
                "exposure_freq": exposure_freq,
                "privilege_weight": privilege_weight,
                "access_freq": access_freq,
                "channel_weight": channel_weight
            }
        }
