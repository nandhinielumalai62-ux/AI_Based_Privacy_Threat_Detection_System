# Project Documentation

## AI-Based Privacy Threat Detection and Sensitive Information Protection System

---

## 1. Abstract
The rapid digitisation of enterprise environments has led to an exponential increase in the exchange of unstructured data, bringing a corresponding surge in the accidental exposure of Personally Identifiable Information (PII) and corporate credentials. Traditional boundary protection systems (firewalls, DLP) rely on simple keyword checks and static signature matching, failing to detect context-driven leaks or evaluate threat risks dynamically. This project introduces a comprehensive, AI-powered Privacy Threat Detection and Sensitive Information Protection System.

By combining regex-based high-confidence matches with NLP-based Named Entity Recognition (NER), the system detects names, credit card numbers, national identification numbers, passwords, and API keys. The system incorporates two distinct machine learning models:
1. An **Isolation Forest** model to detect insider threat anomalies by learning normal access baselines.
2. A **Random Forest Regressor** to predict breach risks and assign remediation recommendations.

Explainable AI (XAI) features details feature weights for risk predictions and anomaly logs, making AI decisions transparent to Security Operations Center (SOC) analysts. Experimental validation confirms that this hybrid pipeline yields a highly secure data boundary while maintaining low false-positive rates, representing a major advancement in automated privacy defense.

---

## 2. Problem Statement
Securing sensitive data is a critical requirement under modern data protection frameworks (such as GDPR, HIPAA, and PCI-DSS). Enterprises face three core issues in privacy management:
1. **Accidental Exposure in Unstructured Files**: Confidential documents (PDFs, DOCX files, images) are frequently uploaded or emailed with unmasked PII, bank account information, or private API keys.
2. **Insider Threats & Anomalous Behavior**: Malicious or compromised internal accounts can access and scan multiple sensitive documents outside normal working hours, bypass detection thresholds, and exfiltrate data.
3. **Black-Box AI Models**: Modern threat detection models fail to explain *why* an event was flagged or *how* a risk score was calculated, preventing analysts from verifying detections.

There is a critical need for an integrated system that can scan unstructured assets, predict breach risks, monitor access anomalies, and explain security decisions using Explainable AI (XAI).

---

## 3. System Architecture
The platform is organized into three major layers: Frontend Visualisation, API Gateway & Services, and the AI/Database Layer.

```mermaid
graph TD
    subgraph Frontend [Client Layer - React SOC Dashboard]
        UI[Console UI: Dashboard, Scanner, Chat]
        Charts[Recharts XAI Visualizer]
    end

    subgraph Gateway [Service Layer - FastAPI API Gate]
        Auth[JWT Authentication & RBAC]
        ScanAPI[Scan & Redact Service]
        ThreatAPI[Behavior Audit Service]
        PredictAPI[Risk Simulator Service]
        ChatAPI[PrivacyGuard AI Copilot]
    end

    subgraph AI_Engines [AI Model & Classifier Layer]
        NER[NLP Engine: spaCy NER + Regex + Luhn]
        IForest[Anomaly Model: Isolation Forest]
        RForest[Risk Predictor: Random Forest]
        XAI[Explainable AI: Feature Importances]
        ChatBrain[QA Classifier: TF-IDF Similarity]
    end

    subgraph Storage [Database Layer]
        DB[(SQLite / PostgreSQL Database)]
    end

    UI -->|HTTPS / JWT| Auth
    Auth --> ScanAPI
    Auth --> ThreatAPI
    Auth --> PredictAPI
    Auth --> ChatAPI

    ScanAPI --> NER
    ScanAPI --> IForest
    ThreatAPI --> IForest
    PredictAPI --> RForest
    RForest --> XAI
    IForest --> XAI
    ChatAPI --> ChatBrain

    NER --> DB
    IForest --> DB
    RForest --> DB
    DB --> UI
```

---

## 4. UML Use Case Diagram
This diagram outlines the primary interactions of the two roles: the Security Analyst and the System Administrator.

```mermaid
leftToRightDirection
actor "Security Analyst" as Analyst
actor "System Administrator" as Admin

rectangle "Privacy Threat Detection System" {
  usecase "Authenticate (JWT)" as UC1
  usecase "Upload & Scan Assets" as UC2
  usecase "Redact & Anonymize Files" as UC3
  usecase "Monitor Anomaly Alerts" as UC4
  usecase "Simulate Risk Sandbox" as UC5
  usecase "Consult PrivacyGuard Chatbot" as UC6
  usecase "Export Compliance Reports" as UC7
  usecase "Manage Analyst Accounts" as UC8
  usecase "Reset System Baseline" as UC9
}

Analyst --> UC1
Analyst --> UC2
Analyst --> UC3
Analyst --> UC4
Analyst --> UC5
Analyst --> UC6
Analyst --> UC7

Admin --> UC1
Admin --> UC4
Admin --> UC8
Admin --> UC9
```

---

## 5. Data Flow Diagram (DFD - Level 1)
Shows the flow of information during file scans, threat evaluations, and database saves.

```mermaid
graph TD
    Doc([Unstructured Document]) -->|1. Upload File| Parse[Text Extractor]
    Parse -->|2. Raw Text| NER[AI NER & Regex Scanner]
    NER -->|3. Identified Leaks| DB[(Database)]
    NER -->|4. Risk Index & Leak Counts| Anom[Behavior Anomaly Evaluator]
    
    Session[User Session Context] -->|5. IP, Time, Freq| Anom
    Anom -->|6. Score Anomaly| IForest{Isolation Forest}
    IForest -->|Anomalous| Alert[Generate Threat Report]
    Alert -->|7. Log Threat Alert| DB
    
    DB -->|8. Load Stats & Visuals| SOC[SOC Dashboard UI]
```

---

## 6. Database Schema Description
The database uses SQLAlchemy mappings to define six core relational tables:

1. **`users`**:
   - `id` (INTEGER, Primary Key)
   - `username` (VARCHAR, Unique)
   - `email` (VARCHAR, Unique)
   - `password_hash` (VARCHAR)
   - `role` (VARCHAR) — *admin* or *analyst*
   - `status` (VARCHAR) — *active* or *suspended*
   - `created_at` (DATETIME)

2. **`uploads`**:
   - `id` (INTEGER, Primary Key)
   - `filename` (VARCHAR)
   - `file_type` (VARCHAR) — *pdf*, *docx*, *txt*, *png*
   - `file_size` (INTEGER)
   - `file_path` (VARCHAR)
   - `risk_score` (FLOAT) — *aggregated leak weight*
   - `leak_count` (INTEGER)
   - `status` (VARCHAR) — *scanned* or *protected*
   - `uploaded_by` (INTEGER, Foreign Key -> `users.id`)
   - `uploaded_at` (DATETIME)

3. **`leaks`**:
   - `id` (INTEGER, Primary Key)
   - `upload_id` (INTEGER, Foreign Key -> `uploads.id`)
   - `leak_type` (VARCHAR) — *Email*, *Credit Card*, *SSN*, *Name*, etc.
   - `risk_level` (VARCHAR) — *Critical*, *High*, *Medium*, *Low*
   - `location` (VARCHAR) — *Line number/paragraph context*
   - `confidence` (FLOAT) — *NER/Regex confidence score*
   - `original_content` (TEXT)
   - `content_masked` (TEXT)
   - `explanation` (TEXT)

4. **`threat_reports`**:
   - `id` (INTEGER, Primary Key)
   - `timestamp` (DATETIME)
   - `threat_type` (VARCHAR) — *Insider Threat*, *Abnormal Access*
   - `severity` (VARCHAR) — *Critical*, *High*, *Medium*, *Low*
   - `source_ip` (VARCHAR)
   - `user_id` (INTEGER, Foreign Key -> `users.id`)
   - `description` (TEXT)
   - `risk_score` (FLOAT) — *AI threat score percentage*
   - `is_resolved` (BOOLEAN)
   - `details_json` (TEXT) — *XAI feature weight JSON*

5. **`risk_history`**:
   - `id` (INTEGER, Primary Key)
   - `date` (DATETIME)
   - `average_risk_score` (FLOAT)
   - `threat_count` (INTEGER)
   - `data_leak_count` (INTEGER)

6. **`audit_logs`**:
   - `id` (INTEGER, Primary Key)
   - `timestamp` (DATETIME)
   - `user_id` (INTEGER, Foreign Key -> `users.id`)
   - `action` (VARCHAR) — *USER_LOGIN*, *FILE_UPLOAD*, *SYSTEM_RESET*, etc.
   - `ip_address` (VARCHAR)
   - `details` (TEXT)

---

## 7. Module Explanation

### AI Sensitive Information Detection Engine
Uses a hybrid approach combining regular expression matching and Natural Language Processing:
- **Regex + Luhn Checksum**: Identifies structural patterns such as emails, SSNs, Aadhaar cards, PAN cards, API keys, and credit cards. Credit cards are validated against the Luhn algorithm to prevent false positives.
- **spaCy Named Entity Recognition (NER)**: Loads the `en_core_web_sm` English pipeline to parse sentences, identifying `PERSON` (names), `GPE` (locations/addresses), and `ORG` (corporate organizations) entities dynamically.

### Intelligent Privacy Threat Detection (Isolation Forest)
An unsupervised machine learning model (`Isolation Forest`) is trained on normal enterprise behavior logs (features include hour of day, request frequency, data volume, external connection binary, and role weights). When an analyst scans a document, the system passes their session profile to the model. Outliers (e.g. high-volume off-hours downloads) yield negative decision paths, triggering high-severity alerts.

### AI Risk Prediction System (Random Forest)
Takes client-side parameters from a sandbox (Data category, exposure frequency, privileges, access rates, transmission channels) and feeds them into a trained `Random Forest Regressor`. The model predicts a precise breach risk percentage, groups it into a risk category (Low to Critical), and compiles a corresponding cybersecurity mitigation checklist.

### Explainable AI Module (XAI)
Ensures the system's decisions are explainable:
- **For scanner leaks**: Displays the matching regex or NLP entity label, confidence, and context.
- **For risk predictions**: Extracts Random Forest feature importances dynamically to display a bar chart showing exactly *which* parameters (e.g., external email channel) contributed most to the risk.
- **For behavioral anomalies**: Compares the simulated vector with normal baseline means, calculating deviation scores to explain why the profile was flagged as suspicious.

### AI Security Assistant Chatbot (PrivacyGuard AI)
Uses a local TF-IDF (Term Frequency-Inverse Document Frequency) vectorizer and Cosine Similarity to compare user text queries against a cybersecurity knowledge base. Additionally, the chatbot checks database session context: if the user asks "What data in my file is risky?", it automatically queries their latest upload, lists detected leaks, and recommends redaction.

---

## 8. Future Enhancements
1. **Transformer-Based OCR**: Implement a local BERT or LayoutLM transformer model to scan image documents and PDFs directly, retaining spatial layout mappings.
2. **Distributed Training**: Scale the Isolation Forest to compile features across a cluster of server nodes (using Apache Spark/Kafka streams).
3. **Hardware Tokens Integration**: Add hardware-based security checks (FIDO2 keys) for administrative approvals of high-risk file decryption requests.
4. **Agentic Redaction**: Integrate a reinforcement learning agent that automatically chooses the best masking policy based on corporate compliance rules.

---

## 9. Research Paper Style Description

### Title: **An Explainable AI Framework for Automated Sensitive Information Detection and Behavioral Risk Mitigation in Enterprise Environments**

**Abstract**:
Modern enterprise security teams face significant challenges in auditing unstructured documents for data leaks and identifying insider threats before exfiltration occurs. Current DLP systems are rigid, while modern ML models remain untransparent "black boxes." In this paper, we propose a novel, self-contained, Explainable AI (XAI) framework that integrates Named Entity Recognition (NER) scanning, Random Forest risk prediction, and Isolation Forest anomaly detection.

Our system uses a hybrid scanner combining regular expressions and spaCy NER to identify Personally Identifiable Information (PII) and credentials. User behavior is audited in real-time using an Isolation Forest trained on baseline logs. A Random Forest model calculates composite breach risk scores for data-sharing profiles.

We introduce local explanation models that trace path lengths in the Isolation Forest and feature importances in the Random Forest, rendering real-time feature contribution charts for security analysts. We demonstrate that this integrated, explainable approach reduces detection times and lowers false positives compared to traditional signature matching. Our prototype demonstrates that local, self-contained AI security modules are practical for real-world enterprise deployments.
