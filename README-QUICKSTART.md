# TrueFace AI-X Quick Start Guide

## 🚀 One-Click Startup

### First Time Setup

**Run once:**
```
setup-first-time.bat
```

This will:
- ✅ Create virtual environment
- ✅ Install all dependencies (Python + Node.js)
- ✅ Download AI models
- ✅ Setup database

---

### Daily Use

**Start both services:**
```
start-trueface.bat
```

This opens two windows:
- Backend (FastAPI) → http://localhost:8000
- Frontend (Next.js) → http://localhost:3000

**Stop all services:**
```
stop-trueface.bat
```

---

## 📂 Batch Files

| File | Purpose |
|------|---------|
| `setup-first-time.bat` | Complete first-time setup (run once) |
| `start-trueface.bat` | Start both backend & frontend |
| `stop-trueface.bat` | Stop all services |

---

## 🌐 Service URLs

After running `start-trueface.bat`:

- **Frontend Dashboard:** http://localhost:3000
- **Backend API:** http://localhost:8000
- **API Documentation:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/api/v1/health

---

## 🔧 Manual Start (Alternative)

If you prefer manual control:

**Backend:**
```powershell
cd backend
..\venv\Scripts\activate
uvicorn app.main:app --reload
```

**Frontend:**
```powershell
cd frontend
npm run dev
```

---

## ❌ Troubleshooting

### "Virtual environment not found"
```
python -m venv venv
pip install -r requirements.txt
```

### "Frontend dependencies not found"
```
cd frontend
npm install
cd ..
```

### "Models unavailable"
```
python scripts/setup_models.py
```

### Port already in use
```
# Stop all services
stop-trueface.bat

# Or manually kill processes
taskkill /F /IM python.exe
taskkill /F /IM node.exe
```

---

## 📋 Requirements

- **Python:** 3.10 or higher
- **Node.js:** 18 or higher
- **Database:** PostgreSQL (configured in .env)
- **Storage:** ~2GB for models and dependencies

---

## 🎯 Quick Test

After starting services:

1. Open http://localhost:3000
2. Navigate to Dashboard
3. Check all models show "READY"
4. Try enrolling a test subject
5. Perform test authentication

---

## 📚 Full Documentation

See [README.md](README.md) for complete documentation.
