import subprocess
import json
import logging

logger = logging.getLogger(__name__)

def run_query(query: str):
    try:
        # Escape double quotes in query for shell
        escaped_query = query.replace('"', '\\"')
        result = subprocess.run(
            f'team-db "{escaped_query}"',
            shell=True,
            capture_output=True,
            text=True,
            check=True
        )
        if result.stdout.strip():
            return json.loads(result.stdout)
        return []
    except subprocess.CalledProcessError as e:
        logger.error(f"Database error: {e.stderr}")
        raise Exception(f"Database error: {e.stderr}")
    except json.JSONDecodeError as e:
        logger.error(f"JSON decode error: {result.stdout}")
        return []

def esc(val):
    if val is None:
        return "NULL"
    if isinstance(val, str):
        return f"'{val.replace(\"'\", \"''\")}'"
    return str(val)

class DB:
    @staticmethod
    def get_user_by_email(email: str):
        users = run_query(f"SELECT * FROM app_users WHERE email = {esc(email)}")
        return users[0] if users else None

    @staticmethod
    def create_user(user_id, email, hashed_password, role):
        run_query(f"INSERT INTO app_users (id, email, hashed_password, role, is_active) VALUES ({esc(user_id)}, {esc(email)}, {esc(hashed_password)}, {esc(role)}, 1)")

    @staticmethod
    def get_business(business_id: str):
        businesses = run_query(f"SELECT * FROM app_businesses WHERE id = {esc(business_id)}")
        return businesses[0] if businesses else None

    @staticmethod
    def get_config(business_id: str):
        configs = run_query(f"SELECT * FROM app_configs WHERE business_id = {esc(business_id)}")
        return configs[0] if configs else None

    @staticmethod
    def create_business(business_id, name, owner_id):
        run_query(f"INSERT INTO app_businesses (id, name, owner_id) VALUES ({esc(business_id)}, {esc(name)}, {esc(owner_id)})")
        run_query(f"INSERT INTO app_configs (business_id) VALUES ({esc(business_id)})")

    @staticmethod
    def get_user_businesses(owner_id: str):
        return run_query(f"SELECT * FROM app_businesses WHERE owner_id = {esc(owner_id)}")

    @staticmethod
    def get_all_businesses():
        return run_query(f"SELECT * FROM app_businesses")

    @staticmethod
    def save_config(config_data: dict):
        business_id = config_data.pop('business_id')
        sets = [f"{k} = {esc(v)}" for k, v in config_data.items()]
        sets_str = ", ".join(sets)
        run_query(f"UPDATE app_configs SET {sets_str} WHERE business_id = {esc(business_id)}")

    @staticmethod
    def save_lead(lead_id, business_id, name, email, message, metadata, created_at):
        run_query(f"INSERT INTO app_leads (id, business_id, name, email, message, metadata, created_at) VALUES ({esc(lead_id)}, {esc(business_id)}, {esc(name)}, {esc(email)}, {esc(message)}, {esc(metadata)}, {esc(created_at)})")

    @staticmethod
    def get_leads(business_id: str):
        return run_query(f"SELECT * FROM app_leads WHERE business_id = {esc(business_id)}")

    @staticmethod
    def get_session(session_id: str):
        sessions = run_query(f"SELECT * FROM app_conversations WHERE session_id = {esc(session_id)}")
        return sessions[0] if sessions else None

    @staticmethod
    def save_session(session_id, business_id, messages, created_at, updated_at):
        exists = run_query(f"SELECT session_id FROM app_conversations WHERE session_id = {esc(session_id)}")
        messages_json = json.dumps(messages)
        if exists:
            run_query(f"UPDATE app_conversations SET messages = {esc(messages_json)}, updated_at = {esc(updated_at)} WHERE session_id = {esc(session_id)}")
        else:
            run_query(f"INSERT INTO app_conversations (session_id, business_id, messages, created_at, updated_at) VALUES ({esc(session_id)}, {esc(business_id)}, {esc(messages_json)}, {esc(created_at)}, {esc(updated_at)})")
