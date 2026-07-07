from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from datetime import datetime, timedelta
import hashlib
import os
import random
import base64
import urllib.request
import urllib.parse
import urllib.error
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / '.env')


def get_demo_mode():
    env_value = os.getenv('DEMO_MODE', 'false').strip().lower()
    if env_value in {'true', '1', 'yes', 'on'}:
        return True
    if env_value in {'false', '0', 'no', 'off'}:
        return False
    return True


def is_twilio_configured():
    return bool(
        os.getenv('TWILIO_ACCOUNT_SID') and
        os.getenv('TWILIO_AUTH_TOKEN') and
        os.getenv('TWILIO_FROM_NUMBER')
    )


# Read DEMO_MODE early at module level
DEMO_MODE = get_demo_mode()
print(f"🔧 DEMO_MODE = {DEMO_MODE}")
print(f"🔧 Twilio configured = {is_twilio_configured()}")

app = Flask(__name__)

# Enable CORS for all routes
CORS(app, resources={r"/api/*": {"origins": "*", "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"]}})

DB_FILE = os.path.join(os.path.dirname(__file__), 'fireguard.db')

# Default country code used when a phone number is entered without one.
# Change this if most of your users are outside India.
DEFAULT_COUNTRY_CODE = os.getenv('DEFAULT_COUNTRY_CODE', '91')

# ==================== DATABASE ====================

def get_db():
    """Get database connection"""
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password):
    """Hash password"""
    return hashlib.sha256(password.encode()).hexdigest()


def hash_value(value):
    """Hash a generic string"""
    return hashlib.sha256(str(value).encode()).hexdigest()


def generate_otp():
    """Generate a 6-digit OTP"""
    return str(random.randint(100000, 999999))


def normalize_phone(phone, default_country_code=DEFAULT_COUNTRY_CODE):
    """
    Convert a user-entered phone number into E.164 format required by Twilio,
    e.g. '9876543210' -> '+919876543210'.

    - If it already starts with '+', it's left as-is.
    - If it starts with '00', that's treated as an international prefix.
    - Otherwise, leading zeros are stripped and the default country code is added.
    """
    phone = (phone or '').strip().replace(' ', '').replace('-', '')
    if phone.startswith('+'):
        return phone
    if phone.startswith('00'):
        return '+' + phone[2:]
    phone = phone.lstrip('0')
    return f'+{default_country_code}{phone}'


def send_sms(phone, otp):
    """
    Send an OTP via Twilio, or fall back to demo mode.

    Returns a dict:
      {'success': True,  'provider': 'demo'}                         -> demo/no Twilio config
      {'success': True,  'provider': 'twilio'}                       -> real SMS sent
      {'success': False, 'provider': 'twilio', 'error': ..., ...}     -> real Twilio failure
    """
    if DEMO_MODE:
        return {'success': True, 'provider': 'demo', 'fallback': True}

    if not is_twilio_configured():
        print('⚠️ Twilio is not configured; using secure fallback mode')
        return {'success': True, 'provider': 'demo', 'fallback': True}

    account_sid = os.getenv('TWILIO_ACCOUNT_SID')
    auth_token = os.getenv('TWILIO_AUTH_TOKEN')
    from_number = os.getenv('TWILIO_FROM_NUMBER')

    to_number = normalize_phone(phone)

    try:
        body = f'FireGuard verification code: {otp}. Valid for 10 minutes.'
        data = urllib.parse.urlencode({
            'To': to_number,
            'From': from_number,
            'Body': body
        }).encode()

        req = urllib.request.Request(
            f'https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json',
            data=data,
            method='POST'
        )
        auth_header = base64.b64encode(f'{account_sid}:{auth_token}'.encode()).decode()
        req.add_header('Authorization', f'Basic {auth_header}')
        req.add_header('Content-Type', 'application/x-www-form-urlencoded')

        with urllib.request.urlopen(req, timeout=15) as response:
            response.read()

        print(f"✅ Twilio SMS sent to {to_number}")
        return {'success': True, 'provider': 'twilio'}

    except urllib.error.HTTPError as http_err:
        try:
            err_body = http_err.read().decode()
        except Exception:
            err_body = str(http_err)
        print(f"❌ Twilio HTTPError {http_err.code} sending to {to_number}: {err_body}")
        return {
            'success': False,
            'provider': 'twilio',
            'error': err_body,
            'error_code': http_err.code
        }

    except urllib.error.URLError as url_err:
        print(f"❌ Twilio URLError sending to {to_number}: {url_err}")
        return {'success': False, 'provider': 'twilio', 'error': str(url_err)}

    except Exception as exc:
        print(f"❌ Twilio send unexpected error sending to {to_number}: {exc}")
        return {'success': False, 'provider': 'twilio', 'error': str(exc)}


def init_db():
    """Initialize database"""
    conn = get_db()
    c = conn.cursor()

    c.execute('''CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY,
        location TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        severity TEXT NOT NULL,
        description TEXT NOT NULL,
        phone TEXT,
        name TEXT,
        email TEXT,
        is_anonymous INTEGER DEFAULT 0,
        status TEXT DEFAULT 'active',
        reported_at TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS admin_locations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        admin_id INTEGER,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (admin_id) REFERENCES admins(id)
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS otp_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone TEXT NOT NULL,
        otp_hash TEXT NOT NULL,
        session_token TEXT,
        verified INTEGER DEFAULT 0,
        expires_at TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute('''CREATE TABLE IF NOT EXISTS tracking_access (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        incident_id TEXT NOT NULL,
        phone TEXT,
        otp_hash TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')

    c.execute("SELECT * FROM admins WHERE username='admin'")
    if not c.fetchone():
        hashed = hash_password('admin123')
        c.execute("INSERT INTO admins (username, password) VALUES (?, ?)", ('admin', hashed))

    conn.commit()
    conn.close()


def generate_incident_id():
    """Generate incident ID"""
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) FROM incidents")
    count = c.fetchone()[0]
    conn.close()
    return f"FG-{str(count + 1).zfill(4)}"


init_db()


# ==================== AUTH ROUTES ====================

@app.route('/api/auth/send-otp', methods=['POST', 'OPTIONS'])
def send_otp():
    """Send a one-time password for report access"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}
        phone = (data.get('phone') or '').strip()

        if not phone:
            return jsonify({'error': 'Phone number is required'}), 400

        otp = generate_otp()
        session_token = hashlib.sha256(f"{phone}:{otp}:{datetime.now()}".encode()).hexdigest()[:24]
        expires_at = (datetime.now() + timedelta(minutes=10)).strftime('%Y-%m-%d %H:%M:%S')

        conn = get_db()
        c = conn.cursor()
        c.execute('''INSERT INTO otp_sessions (phone, otp_hash, session_token, expires_at)
                     VALUES (?, ?, ?, ?)''',
                  (phone, hash_value(otp), session_token, expires_at))
        conn.commit()
        conn.close()

        sms_result = send_sms(phone, otp)

        # If Twilio was actually attempted and failed, surface the real error
        # instead of silently pretending the OTP was sent.
        if sms_result.get('provider') == 'twilio' and not sms_result.get('success'):
            return jsonify({
                'error': 'Failed to send SMS via Twilio',
                'details': sms_result.get('error', 'Unknown Twilio error'),
                'error_code': sms_result.get('error_code')
            }), 502

        payload = {
            'success': True,
            'message': 'OTP sent successfully',
            'expires_in_minutes': 10
        }
        if sms_result.get('provider') == 'demo':
            payload['message'] = 'Demo OTP generated successfully'

        return jsonify(payload), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/auth/verify-otp', methods=['POST', 'OPTIONS'])
def verify_otp():
    """Verify an OTP and create a temporary session"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}
        phone = (data.get('phone') or '').strip()
        otp = (data.get('otp') or '').strip()

        if not phone or not otp:
            return jsonify({'error': 'Phone number and OTP are required'}), 400

        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM otp_sessions WHERE phone=? ORDER BY id DESC LIMIT 1", (phone,))
        record = c.fetchone()
        conn.close()

        if not record:
            return jsonify({'error': 'No OTP found for this number'}), 404

        expires_at = record['expires_at']
        if datetime.now() > datetime.strptime(expires_at, '%Y-%m-%d %H:%M:%S'):
            return jsonify({'error': 'OTP has expired'}), 401

        if record['otp_hash'] != hash_value(otp):
            return jsonify({'error': 'Invalid OTP'}), 401

        conn = get_db()
        c = conn.cursor()
        c.execute('''UPDATE otp_sessions SET verified=1 WHERE id=?''', (record['id'],))
        conn.commit()
        conn.close()

        return jsonify({
            'success': True,
            'message': 'OTP verified successfully',
            'session_token': record['session_token'],
            'expires_at': (datetime.now() + timedelta(minutes=30)).strftime('%Y-%m-%d %H:%M:%S')
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ==================== ADMIN ROUTES ====================

@app.route('/api/admin/login', methods=['POST', 'OPTIONS'])
def admin_login():
    """Admin login"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}
        username = data.get('username')
        password = data.get('password')

        if not username or not password:
            return jsonify({'error': 'Missing credentials'}), 400

        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM admins WHERE username=?", (username,))
        admin = c.fetchone()
        conn.close()

        if admin and admin['password'] == hash_password(password):
            return jsonify({'success': True, 'message': 'Login successful', 'admin_id': admin['id']}), 200

        return jsonify({'error': 'Invalid credentials'}), 401
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/admin/location', methods=['POST', 'OPTIONS'])
def update_admin_location():
    """Update admin GPS location"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}
        admin_id = data.get('admin_id')
        latitude = data.get('latitude')
        longitude = data.get('longitude')

        if not admin_id or latitude is None or longitude is None:
            return jsonify({'error': 'Missing required fields'}), 400

        conn = get_db()
        c = conn.cursor()
        c.execute('''INSERT INTO admin_locations (admin_id, latitude, longitude)
                     VALUES (?, ?, ?)''',
                  (admin_id, latitude, longitude))
        conn.commit()
        conn.close()

        return jsonify({'status': 'location_updated'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/admin/locations', methods=['GET', 'OPTIONS'])
def get_admin_locations():
    """Get all admin locations"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        conn = get_db()
        c = conn.cursor()
        c.execute('''SELECT al.id, al.admin_id, a.username, al.latitude, al.longitude, al.timestamp
                     FROM admin_locations al
                     JOIN admins a ON al.admin_id = a.id
                     ORDER BY al.timestamp DESC
                     LIMIT 50''')
        locations = [dict(row) for row in c.fetchall()]
        conn.close()
        return jsonify(locations), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ==================== INCIDENT ROUTES ====================

@app.route('/api/stats', methods=['GET', 'OPTIONS'])
def get_stats():
    """Get statistics"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        conn = get_db()
        c = conn.cursor()

        c.execute("SELECT COUNT(*) FROM incidents WHERE status='active'")
        active = c.fetchone()[0]

        c.execute("SELECT COUNT(*) FROM incidents WHERE status='resolved'")
        resolved = c.fetchone()[0]

        c.execute("SELECT COUNT(*) FROM incidents")
        total = c.fetchone()[0]

        conn.close()

        resolved_rate = int((resolved / total * 100)) if total > 0 else 0

        return jsonify({
            'incidents': total,
            'resolved': resolved_rate,
            'avgTime': 7.4,
            'units': 38,
            'active': active
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/incidents', methods=['GET', 'OPTIONS'])
def get_incidents():
    """Get all incidents"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM incidents ORDER BY created_at DESC")
        incidents = [dict(row) for row in c.fetchall()]
        conn.close()
        return jsonify(incidents), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/incidents', methods=['POST', 'OPTIONS'])
def create_incident():
    """Create incident with GPS coordinates"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}

        if not data.get('location') or not data.get('severity') or not data.get('description'):
            return jsonify({'error': 'Missing required fields'}), 400

        phone = (data.get('phone') or '').strip()
        session_token = (data.get('session_token') or '').strip()
        if not phone or not session_token:
            return jsonify({'error': 'OTP verification is required before reporting'}), 401

        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM otp_sessions WHERE phone=? AND session_token=? AND verified=1 ORDER BY id DESC LIMIT 1", (phone, session_token))
        auth = c.fetchone()
        if not auth:
            conn.close()
            return jsonify({'error': 'OTP session expired or invalid'}), 401

        if datetime.now() > datetime.strptime(auth['expires_at'], '%Y-%m-%d %H:%M:%S'):
            conn.close()
            return jsonify({'error': 'OTP session expired or invalid'}), 401

        incident_id = generate_incident_id()
        reported_at = datetime.now().strftime('%H:%M')
        is_anonymous = 1 if data.get('is_anonymous') else 0
        latitude = data.get('latitude')
        longitude = data.get('longitude')

        c.execute('''INSERT INTO incidents
                     (id, location, latitude, longitude, severity, description, phone, name, email, is_anonymous, status, reported_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                  (incident_id, data['location'], latitude, longitude, data['severity'],
                   data['description'], phone, data.get('name'), data.get('email'), is_anonymous, 'active', reported_at))

        c.execute('''INSERT INTO tracking_access (incident_id, phone, otp_hash)
                     VALUES (?, ?, ?)''',
                  (incident_id, phone, auth['otp_hash']))
        conn.commit()
        conn.close()

        return jsonify({'id': incident_id, 'status': 'created', 'tracking_id': incident_id}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/incidents/<incident_id>', methods=['GET', 'OPTIONS'])
def get_incident(incident_id):
    """Get specific incident"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM incidents WHERE id=?", (incident_id,))
        row = c.fetchone()
        conn.close()

        if row:
            return jsonify(dict(row)), 200
        return jsonify({'error': 'Incident not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/track/incident', methods=['POST', 'OPTIONS'])
def track_incident():
    """Verify OTP-based incident tracking access"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}
        incident_id = (data.get('incident_id') or '').strip().upper()
        phone = (data.get('phone') or '').strip()
        otp = (data.get('otp') or '').strip()

        if not incident_id or not otp:
            return jsonify({'error': 'Incident ID and OTP are required'}), 400

        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT * FROM tracking_access WHERE incident_id=?", (incident_id,))
        tracking = c.fetchone()
        if not tracking:
            conn.close()
            return jsonify({'error': 'Tracking access not found'}), 404

        if phone and tracking['phone'] and tracking['phone'] != phone:
            conn.close()
            return jsonify({'error': 'Phone number does not match this incident'}), 401

        if tracking['otp_hash'] != hash_value(otp):
            conn.close()
            return jsonify({'error': 'Invalid OTP'}), 401

        c.execute("SELECT * FROM incidents WHERE id=?", (incident_id,))
        incident = c.fetchone()
        c.execute('''SELECT al.id, al.admin_id, a.username, al.latitude, al.longitude, al.timestamp
                     FROM admin_locations al
                     JOIN admins a ON al.admin_id = a.id
                     ORDER BY al.timestamp DESC
                     LIMIT 10''')
        locations = [dict(row) for row in c.fetchall()]
        conn.close()

        if not incident:
            return jsonify({'error': 'Incident not found'}), 404

        return jsonify({'incident': dict(incident), 'admin_locations': locations}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/incidents/<incident_id>', methods=['PUT', 'OPTIONS'])
def update_incident(incident_id):
    """Update incident"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}

        conn = get_db()
        c = conn.cursor()
        c.execute("UPDATE incidents SET status=? WHERE id=?",
                  (data.get('status'), incident_id))
        conn.commit()
        conn.close()

        return jsonify({'status': 'updated'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/incidents/<incident_id>', methods=['DELETE', 'OPTIONS'])
def delete_incident(incident_id):
    """Delete incident"""
    if request.method == 'OPTIONS':
        return '', 200

    try:
        conn = get_db()
        c = conn.cursor()
        c.execute("DELETE FROM incidents WHERE id=?", (incident_id,))
        conn.commit()
        conn.close()

        return jsonify({'status': 'deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/health', methods=['GET', 'OPTIONS'])
def health():
    """Health check"""
    if request.method == 'OPTIONS':
        return '', 200
    return jsonify({'status': 'ok', 'message': 'Backend is running'}), 200


# ==================== ERROR HANDLERS ====================

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Route not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    print("🚀 Starting FireGuard Backend on http://localhost:5000")
    app.run(debug=True, port=5000, host='0.0.0.0')