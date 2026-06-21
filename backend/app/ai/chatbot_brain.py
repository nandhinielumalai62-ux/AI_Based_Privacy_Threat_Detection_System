import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from datetime import datetime

KNOWLEDGE_BASE = [
    {
        "intent": "protect_files",
        "questions": [
            "how do i protect my files",
            "how can i mask data",
            "how do i redact sensitive information",
            "anonymize file data",
            "protect document leaks"
        ],
        "answer": "To protect your files, navigate to the 'Document Scanner' page, upload a document (PDF, DOCX, TXT, or Image), and select a protection action: 'Masking' (e.g., card numbers show as ****), 'Redaction' (replaces with tags like [EMAIL_REDACTED]), 'Anonymization' (replaces names with synthetic tokens), or 'Encryption Simulation' (converts data to base64 tokens)."
    },
    {
        "intent": "anomaly_threats",
        "questions": [
            "what is an anomaly threat",
            "how are insider threats detected",
            "abnormal access patterns",
            "suspicious behavior detection",
            "isolation forest explanation"
        ],
        "answer": "Our system monitors user behavior in real-time. We use an AI Isolation Forest machine learning model trained on enterprise access baselines. It analyzes variables such as time of access, access frequency, data volume, external IP access, and role privileges. If a user's behavior deviates significantly from normal (e.g., scanning multiple financial documents at 2 AM from a home IP), it flags a High Severity Threat alert on the SOC dashboard."
    },
    {
        "intent": "scanner_capabilities",
        "questions": [
            "what data can you scan",
            "what sensitive information is detected",
            "can you find credit cards",
            "ner detection types",
            "what files are supported"
        ],
        "answer": "The AI Sensitive Information Scanner reads PDF, DOCX, TXT, and Image assets. It identifies PII and credentials using a hybrid engine: Regex and Luhn Checksums for credit cards, emails, SSNs, PAN cards, Aadhaar cards, bank details, and API keys; and spaCy Named Entity Recognition (NER) for Person Names, Locations/Addresses, and Organizations."
    },
    {
        "intent": "risk_prediction",
        "questions": [
            "how does risk prediction work",
            "what is the privacy risk score",
            "random forest risk system",
            "predict data breach possibility"
        ],
        "answer": "The AI Risk Prediction module uses a Random Forest Regressor. It takes inputs such as asset classification, sharing channels (e.g., External Email vs. Internal Network), exposure frequency, and privilege levels. It calculates a breach probability score (0-100%) and categorizes the risk from Low to Critical, generating mitigation suggestions."
    },
    {
        "intent": "explainable_ai",
        "questions": [
            "what is explainable ai",
            "why was this detected",
            "xai module explanation",
            "model confidence scores"
        ],
        "answer": "Explainable AI (XAI) ensures security analysts understand the reasoning behind AI decisions. For file scans, it lists pattern matching criteria and model confidence. For risk predictions, it calculates the SHAP-style contributions of each input variable (rendered as a bar chart) to explain exactly why the breach probability is high. For anomalies, it highlights the features (like off-hours or mass access) that deviated from normal baseline means."
    },
    {
        "intent": "general_security",
        "questions": [
            "what is privacyguard ai",
            "how can i secure data",
            "cybersecurity advice",
            "help me prevent data leaks"
        ],
        "answer": "I am PrivacyGuard AI, your virtual security assistant. I help you analyze file leaks, explain model decisions, and understand risk patterns. To secure data: 1) Never share unencrypted files over email/Slack, 2) Use the scanner to mask all PII before sharing, 3) Regularly audit admin access logs, and 4) Monitor the SOC dashboard for suspicious behavioral anomalies."
    }
]

class ChatbotBrain:
    def __init__(self):
        self.vectorizer = TfidfVectorizer(stop_words='english')
        self.corpus_questions = []
        self.corpus_mapping = []

        # Flatten questions and map back to answers
        for idx, item in enumerate(KNOWLEDGE_BASE):
            for q in item["questions"]:
                self.corpus_questions.append(q)
                self.corpus_mapping.append(idx)

        # Fit vectorizer
        self.tfidf_matrix = self.vectorizer.fit_transform(self.corpus_questions)

    def respond(self, message: str) -> dict:
        """
        Takes a message, calculates TF-IDF cosine similarity, 
        and returns the best matching answer.
        """
        cleaned_msg = message.lower().strip()
        
        # Simple exact matches or short greetings
        greetings = ["hello", "hi", "hey", "greetings", "good morning", "good afternoon"]
        if cleaned_msg in greetings:
            return {
                "reply": "Hello! I am PrivacyGuard AI. Ask me about sensitive information scanning, anomaly threats, risk prediction, or how to redact files.",
                "detected_intent": "greeting"
            }

        # Vectorize incoming query
        query_vector = self.vectorizer.transform([cleaned_msg])
        
        # Compute cosine similarity
        similarities = cosine_similarity(query_vector, self.tfidf_matrix)[0]
        best_match_idx = np.argmax(similarities)
        best_score = similarities[best_match_idx]

        # Confidence threshold
        if best_score > 0.25:
            kb_idx = self.corpus_mapping[best_match_idx]
            match_item = KNOWLEDGE_BASE[kb_idx]
            return {
                "reply": match_item["answer"],
                "detected_intent": match_item["intent"]
            }
        else:
            return {
                "reply": "I'm not entirely sure how to answer that. You can ask me how to scan files, what data types we detect, how anomaly detection works, or how to get explainable risk scores.",
                "detected_intent": "unknown"
            }
