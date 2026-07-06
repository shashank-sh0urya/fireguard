# FireGuard Bangalore - Modern Fire Emergency Response Platform

**Built by**: Bhoomika • Chandhana • Akshay

## Quick Start

### 1. Install Backend
```bash
cd backend
pip install -r requirements.txt
python app.py
```

### SMS Configuration (Real OTP Delivery)
Set these environment variables before starting the backend:

```bash
set TWILIO_ACCOUNT_SID=AC70223be27771bdbf4859ba0bd2021d68
set TWILIO_AUTH_TOKEN=985d40d0d4efc59743682708bb98c484
set TWILIO_FROM_NUMBER=+15551234567
```

For free developer/demo testing, you can enable demo mode:

```bash
set DEMO_MODE=True
```

### 2. Install Frontend (New Terminal)
```bash
cd frontend
npm install
npm run dev
```

### 3. Open Browser
Visit: **http://localhost:3000**

## Admin Login
- **Username**: admin
- **Password**: admin123

## Features
✅ Modern UI with gradient design  
✅ Report Fire (Anonymous or Detailed)  
✅ Track Incidents in Real-time  
✅ Admin Dashboard with Database Management  
✅ SQLite Database  
✅ Bangalore Fire Zones  
✅ Developer Credits  

## API Endpoints
- POST `/api/admin/login` - Admin authentication
- GET `/api/stats` - Platform statistics
- GET `/api/incidents` - Get all incidents
- POST `/api/incidents` - Create incident
- GET `/api/incidents/<id>` - Get specific incident
- PUT `/api/incidents/<id>` - Update incident status
- DELETE `/api/incidents/<id>` - Delete incident

## Tech Stack
- Frontend: React 18 + Vite
- Backend: Python Flask + Flask-CORS
- Database: SQLite
- Styling: Modern CSS

## Version
2.0.0 - Complete Rebuild with Fixed Frontend-Backend Connection
