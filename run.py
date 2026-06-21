import os
import sys
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
BACKEND_DIR = BASE_DIR / "backend"
VENV_DIR = BACKEND_DIR / ".venv"

def main():
    print("==========================================================================")
    print(" AI-Based Privacy Threat Detection & Sensitive Information Protection System")
    print("==========================================================================")

    # 1. Check virtual environment
    if not VENV_DIR.exists():
        print(f"[*] Creating Python virtual environment in {VENV_DIR}...")
        try:
            subprocess.check_call([sys.executable, "-m", "venv", str(VENV_DIR)])
            print("[+] Virtual environment created successfully.")
        except Exception as e:
            print(f"[-] Failed to create virtual environment: {e}")
            sys.exit(1)

    # Resolve python and pip executables inside the virtual environment
    if sys.platform == "win32":
        python_exe = VENV_DIR / "Scripts" / "python.exe"
        pip_exe = VENV_DIR / "Scripts" / "pip.exe"
    else:
        python_exe = VENV_DIR / "bin" / "python"
        pip_exe = VENV_DIR / "bin" / "pip"

    # 2. Check and install dependencies
    requirements_file = BACKEND_DIR / "requirements.txt"
    if requirements_file.exists():
        print("[*] Checking backend dependencies...")
        try:
            subprocess.check_call([str(pip_exe), "install", "-r", str(requirements_file)])
            print("[+] Backend dependencies verified/installed.")
        except Exception as e:
            print(f"[-] Failed to install requirements: {e}")
            sys.exit(1)

    # 3. Run model setup and database seeding
    setup_script = BACKEND_DIR / "setup_models.py"
    if setup_script.exists():
        print("[*] Initializing security models and databases...")
        try:
            # We run it using the venv python interpreter
            env = os.environ.copy()
            env["PYTHONPATH"] = str(BASE_DIR)
            subprocess.check_call([str(python_exe), str(setup_script)], env=env)
        except Exception as e:
            print(f"[-] Database seeding failed: {e}")
            sys.exit(1)

    # 4. Run FastAPI backend server
    print("\n[+] Starting FastAPI security gate server on http://127.0.0.1:8000 ...")
    print("[+] ACCESS CODES:")
    print("    - Admin Analyst:   admin        / admin123")
    print("    - Security Analyst: analyst_smith / analyst123")
    print("==========================================================================")

    try:
        # Run Uvicorn directly from python interpreter
        cmd = [
            str(python_exe), 
            "-m", "uvicorn", 
            "backend.app.main:app", 
            "--host", "127.0.0.1", 
            "--port", "8000", 
            "--reload"
        ]
        
        # Add backend to python path
        env = os.environ.copy()
        env["PYTHONPATH"] = str(BASE_DIR)
        
        # Start server (this blocks)
        subprocess.check_call(cmd, env=env)
        
    except KeyboardInterrupt:
        print("\n[*] SOC console disconnected. Systems shutting down.")
    except Exception as e:
        print(f"[-] Server execution terminated with error: {e}")

if __name__ == "__main__":
    main()
