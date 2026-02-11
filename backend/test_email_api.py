import os
import requests
import json
from dotenv import load_dotenv

load_dotenv()

REDMINE_URL = os.getenv("REDMINE_URL")
REDMINE_KEY = os.getenv("REDMINE_KEY")

# Use the ticket ID from the HAR file or a safe test ID if known. 
# Since I don't want to spam a real ticket potentially, I'll try to find one or use a fairly high/recent one if I could.
# But for now I'll trust the user and use a variable I can set, or default to the one in HAR: 52175
ISSUE_ID = 52175

headers = {
    "X-Redmine-API-Key": REDMINE_KEY,
    "Content-Type": "application/json"
}

def test_payload(name, payload):
    print(f"\n--- Testing Payload: {name} ---")
    print(json.dumps(payload, indent=2))
    try:
        url = f"{REDMINE_URL}/issues/{ISSUE_ID}.json"
        response = requests.put(url, headers=headers, json=payload)
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text}")
    except Exception as e:
        print(f"Error: {e}")

# Payload 1: Nested inside 'issue' (What python-redmine likely does)
payload_nested = {
    "issue": {
        "notes": "Test API: Nested helpdesk param",
        "helpdesk": {
            "is_send_mail": 1
        }
    }
}

# Payload 2: Sibling to 'issue' (Top level)
payload_sibling = {
    "issue": {
        "notes": "Test API: Sibling helpdesk param"
    },
    "helpdesk": {
        "is_send_mail": 1
    }
}

# Payload 3: Flattened inside 'issue' (Sometimes plugins just flatten keys)
payload_flattened = {
    "issue": {
        "notes": "Test API: Flattened is_send_mail",
        "is_send_mail": 1
    }
}

# Uncomment the one you want to run, or run carefully.
# I will run 'sibling' first as that matches the form structure roughly.
test_payload("Sibling", payload_sibling)
