import sqlite3

DB_FILE = 'fireguard.db'

def migrate():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    print("Checking for missing columns...")
    
    # Check columns in incidents table
    c.execute("PRAGMA table_info(incidents)")
    columns = [row[1] for row in c.fetchall()]
    
    if 'latitude' not in columns:
        print("Adding 'latitude' column to 'incidents' table...")
        c.execute("ALTER TABLE incidents ADD COLUMN latitude REAL")
    
    if 'longitude' not in columns:
        print("Adding 'longitude' column to 'incidents' table...")
        c.execute("ALTER TABLE incidents ADD COLUMN longitude REAL")
        
    # Check if admin_locations table exists
    c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='admin_locations'")
    if not c.fetchone():
        print("Creating 'admin_locations' table...")
        c.execute('''CREATE TABLE admin_locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            admin_id INTEGER,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )''')
    
    conn.commit()
    conn.close()
    print("Migration completed successfully!")

if __name__ == "__main__":
    migrate()
