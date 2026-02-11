import requests
import json

print("Testing Redmine API connection...")
print("=" * 50)

# Test the kanban endpoint
try:
    response = requests.get("http://localhost:8000/api/kanban")
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print("\n✅ API is working!")
        print(f"\nAction Required: {len(data.get('action_required', []))} tickets")
        print(f"Waiting Return: {len(data.get('waiting_return', []))} tickets")
        print(f"Follow-up Needed: {len(data.get('followup_needed', []))} tickets")
        
        print("\n" + "=" * 50)
        print("Sample data:")
        print(json.dumps(data, indent=2, ensure_ascii=False))
    else:
        print(f"\n❌ Error: {response.status_code}")
        print(response.text)
        
except requests.exceptions.ConnectionError:
    print("\n❌ Cannot connect to backend!")
    print("Make sure the backend is running: python -m uvicorn main:app --reload --port 8000")
except Exception as e:
    print(f"\n❌ Error: {e}")
