import subprocess
import json
import uuid
from app.core import security

def run_query(query: str):
    escaped_query = query.replace('"', '\\"')
    subprocess.run(f'team-db "{escaped_query}"', shell=True, check=True)

def seed():
    # Create a client user
    user_id = str(uuid.uuid4())
    hashed_pw = security.get_password_hash("password123")
    
    # Check if user exists
    check = subprocess.run(f'team-db "SELECT id FROM app_users WHERE email = \'client@example.com\'"', shell=True, capture_output=True, text=True)
    if not json.loads(check.stdout):
        run_query(f"INSERT INTO app_users (id, email, hashed_password, role, is_active) VALUES ('{user_id}', 'client@example.com', '{hashed_pw}', 'client', 1)")
        
        # Create a business
        business_id = "sample-plumbing"
        run_query(f"INSERT INTO app_businesses (id, name, owner_id) VALUES ('{business_id}', 'Dublin Plumbers', '{user_id}')")
        
        # Create config
        run_query(f"""
            INSERT INTO app_configs (
                business_id, receptionist_name, business_description, welcome_message, tone
            ) VALUES (
                '{business_id}', 'Emma', 'Dublin Plumbers is a family-run business.', 'Hi! I am Emma from Dublin Plumbers 👋 How can I help you today?', 'Friendly'
            )
        """)
        print("Database seeded!")
    else:
        print("Already seeded.")

if __name__ == "__main__":
    seed()
