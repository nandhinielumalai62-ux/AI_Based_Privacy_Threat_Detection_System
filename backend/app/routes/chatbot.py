from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from datetime import datetime

from backend.app.database import get_db
from backend.app.models import User, Upload, Leak
from backend.app.schemas import ChatInput, ChatOutput
from backend.app.auth import get_current_user
from backend.app.ai.chatbot_brain import ChatbotBrain

chatbot_brain = ChatbotBrain()

router = APIRouter(prefix="/api/chatbot", tags=["chatbot"])

@router.post("/message", response_model=ChatOutput)
def chat_with_assistant(
    payload: ChatInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user_msg = payload.message.lower().strip()
    
    # 1. Check if the user is asking about their uploaded files or leaks
    context_triggered = False
    context_reply = ""
    
    file_keywords = ["what data is risky", "is my file risky", "leaks in my file", "what leaks", "my uploaded file", "my document"]
    if any(k in user_msg for k in file_keywords):
        # Fetch latest upload for this user
        latest_upload = db.query(Upload).filter(Upload.uploaded_by == current_user.id).order_by(Upload.uploaded_at.desc()).first()
        if latest_upload:
            leaks = db.query(Leak).filter(Leak.upload_id == latest_upload.id).all()
            leak_types = list(set([l.leak_type for l in leaks]))
            
            if len(leaks) > 0:
                leak_str = ", ".join(leak_types)
                context_reply = (
                    f"Your most recently scanned file is **'{latest_upload.filename}'** (Risk Score: **{latest_upload.risk_score}%**). "
                    f"It contains **{latest_upload.leak_count}** sensitive exposure points, including: **{leak_str}**. "
                    f"I highly recommend that you apply masking or redaction using the data protection module before distributing it."
                )
            else:
                context_reply = f"Your latest uploaded file **'{latest_upload.filename}'** has been successfully scanned, and **no sensitive leaks** were found (Risk Score: 0%). It is safe to use within trusted boundaries."
            context_triggered = True
        else:
            context_reply = "You haven't uploaded any documents in this session yet. Go to the 'Document Scanner' page to upload a file (PDF, Word, or Text), and I will analyze it for you!"
            context_triggered = True

    # 2. If no context matched, call standard TF-IDF response engine
    if context_triggered:
        reply = context_reply
        intent = "file_context"
    else:
        res = chatbot_brain.respond(payload.message)
        reply = res["reply"]
        intent = res["detected_intent"]

    return {
        "reply": reply,
        "timestamp": datetime.utcnow(),
        "detected_intent": intent
    }
