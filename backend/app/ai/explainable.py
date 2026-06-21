import numpy as np
from typing import Dict, Any, List
from backend.app.ai.predictor import RiskPredictor
from backend.app.ai.anomaly import AnomalyDetector

class ExplainableAI:
    def __init__(self, predictor: RiskPredictor, anomaly_detector: AnomalyDetector):
        self.predictor = predictor
        self.anomaly_detector = anomaly_detector

    def explain_risk_prediction(self, prediction_result: dict) -> dict:
        """
        Explains a Random Forest risk prediction by calculating feature importances 
        and relative risk contributions of the individual's inputs.
        """
        model = self.predictor.model
        raw_feats = prediction_result.get("raw_features", {})
        
        # 1. Global Feature Importances from RF
        feature_names = [
            "Data Classification", 
            "Sharing Exposure Frequency", 
            "User Access Privilege", 
            "Access Frequency", 
            "Sharing Channel"
        ]
        
        if model and hasattr(model, "feature_importances_"):
            importances = model.feature_importances_
        else:
            # Fallback default importances if model not fitted
            importances = np.array([0.30, 0.25, 0.20, 0.10, 0.15])

        global_importance = {name: round(float(imp) * 100, 1) for name, imp in zip(feature_names, importances)}

        # 2. Local feature contribution (XAI explanation of this specific prediction)
        # Approximate contribution of each feature by multiplying normalized feature value with its importance
        # Feature values:
        # data_weight: 0 to 4 (normalize by /4)
        # exposure_freq: 1 to 100 (normalize by /100)
        # privilege_weight: 0.1 to 1.0 (normalize by /1.0)
        # access_freq: 1 to 100 (normalize by /100)
        # channel_weight: 1 to 4 (normalize by /4)
        
        norm_values = {
            "Data Classification": raw_feats.get("data_weight", 1) / 4.0,
            "Sharing Exposure Frequency": raw_feats.get("exposure_freq", 10) / 100.0,
            "User Access Privilege": raw_feats.get("privilege_weight", 0.6) / 1.0,
            "Access Frequency": raw_feats.get("access_freq", 10) / 100.0,
            "Sharing Channel": raw_feats.get("channel_weight", 1) / 4.0
        }

        # Calculate raw contribution products
        contributions = {}
        total_prod = 0.0
        for name, imp in zip(feature_names, importances):
            val = norm_values.get(name, 0.5)
            prod = val * imp
            contributions[name] = prod
            total_prod += prod

        # Normalize contribution percentages to sum to 100% of the prediction risk
        local_contributions = {}
        if total_prod > 0:
            for name, prod in contributions.items():
                local_contributions[name] = round((prod / total_prod) * 100, 1)
        else:
            local_contributions = {name: 20.0 for name in feature_names}

        # 3. Dynamic textual explanation generator
        factors = []
        max_contrib_feature = max(local_contributions, key=local_contributions.get)
        
        if max_contrib_feature == "Data Classification" and raw_feats.get("data_weight", 0) >= 3:
            factors.append("The presence of critical Financial/Health data is the primary risk driver.")
        elif max_contrib_feature == "Sharing Exposure Frequency" and raw_feats.get("exposure_freq", 0) > 50:
            factors.append("High volume and frequency of files sharing significantly inflates the exposure window.")
        elif max_contrib_feature == "Sharing Channel" and raw_feats.get("channel_weight", 0) >= 3:
            factors.append("Transmission over external channels (like Email or Cloud) is driving the high vulnerability rating.")
        else:
            factors.append(f"Cumulative combination of access profiles, primarily driven by '{max_contrib_feature}'.")

        return {
            "global_importance": global_importance,
            "local_contributions": local_contributions,
            "reasoning_statement": " ".join(factors)
        }

    def explain_anomaly_detection(self, hour: float, scans: int, risk_sum: float, external: int, role: int) -> dict:
        """
        Explains why the Isolation Forest flagged an access event as anomalous.
        Compares inputs against baseline averages and determines feature deviation weights.
        """
        # Baseline normal means (from synthetic generator)
        baseline_means = {
            "hour_of_day": 13.5,        # middle of 9-18
            "files_scanned_1h": 2.5,    # middle of 1-4
            "risk_score_sum": 22.5,     # middle of 5-40
            "external_access": 0.1,     # mostly local
            "user_role_weight": 2.0     # average role
        }

        # Calculate deviation scores
        deviations = {
            "Time of Day (Off-hours)": abs(hour - baseline_means["hour_of_day"]),
            "Scan Volume (Mass Access)": max(0.0, scans - baseline_means["files_scanned_1h"]),
            "Risk Score Aggregation": max(0.0, risk_sum - baseline_means["risk_score_sum"]),
            "Network Access Type": float(external == 1),
            "User Role Level": float(role >= 3)
        }

        # Scale deviations by arbitrary weights to get relative anomaly contributions
        scaled_contrib = {
            "Time of Day (Off-hours)": deviations["Time of Day (Off-hours)"] * 4.0,  # Max deviation ~12 * 4 = 48
            "Scan Volume (Mass Access)": deviations["Scan Volume (Mass Access)"] * 3.0,
            "Risk Score Aggregation": deviations["Risk Score Aggregation"] * 0.4,
            "Network Access Type": deviations["Network Access Type"] * 35.0,
            "User Role Level": deviations["User Role Level"] * 20.0
        }

        total_contrib = sum(scaled_contrib.values())
        if total_contrib > 0:
            anomaly_contributions = {k: round((v / total_contrib) * 100, 1) for k, v in scaled_contrib.items()}
        else:
            anomaly_contributions = {
                "Time of Day (Off-hours)": 20.0,
                "Scan Volume (Mass Access)": 20.0,
                "Risk Score Aggregation": 20.0,
                "Network Access Type": 20.0,
                "User Role Level": 20.0
            }

        # Text explanation
        reasons = []
        if hour < 7 or hour > 20:
            reasons.append(f"Activity occurred at {int(hour):02d}:00 (typical SOC shift is 09:00 - 18:00).")
        if scans > 10:
            reasons.append(f"Scanned {scans} documents in a single hour, exceeding baseline threshold limit of 5.")
        if external == 1:
            reasons.append("Connection established from outside the enterprise network boundary (External IP).")
        if risk_sum > 100:
            reasons.append(f"Combined document risk score is {risk_sum:.1f}, indicating multiple high-value PII leaks.")

        if not reasons:
            reasons.append("Slight deviations across multiple security indicators flagged standard behavior profile threshold.")

        return {
            "contributions": anomaly_contributions,
            "reasons": reasons
        }
