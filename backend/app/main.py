import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.database import engine, Base
from backend.app.routes import auth, dashboard, scan, threats, predictions, chatbot, admin

from fastapi.responses import HTMLResponse
from pathlib import Path

# Create tables in SQLite
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI-Based Privacy Threat Detection and Sensitive Information Protection System",
    description="Enterprise Security SOC Platform Backend API",
    version="1.0.0"
)

# CORS configuration
# React standard development servers run on 5173 or 3000
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For testing accessibility across multiple hostnames
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(scan.router)
app.include_router(threats.router)
app.include_router(predictions.router)
app.include_router(chatbot.router)
app.include_router(admin.router)

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"

# Serve React static assets
if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

# Serve React index.html for all non-API routes (supporting SPA routing)
@app.get("/{catchall:path}", response_class=FileResponse)
def serve_frontend(catchall: str):
    index_path = FRONTEND_DIST / "index.html"
    if index_path.exists():
        return FileResponse(index_path)
    return HTMLResponse(content="<h1>AI-Based Privacy Threat Detection System Online</h1>")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="127.0.0.1", port=8000, reload=True)
