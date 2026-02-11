from redminelib import Redmine
import os
from datetime import datetime, timedelta, timezone

class RedmineService:
    def __init__(self):
        self.url = os.getenv("REDMINE_URL")
        self.key = os.getenv("REDMINE_KEY")
        if not self.url or not self.key:
            raise ValueError("REDMINE_URL and REDMINE_KEY must be set")
        self.redmine = Redmine(self.url, key=self.key, requests={'timeout': 10})

    def get_current_user(self):
        return self.redmine.user.get('current')

    def check_candidates(self):
        # Logic: 
        # 1. Status = Waiting for client (You need to find the ID for this status, or filter by name)
        # 2. Last updated > 2 days ago
        # 3. Last note by current user
        
        # For optimization, we fetch open issues and filter in python
        user = self.get_current_user()
        issues = self.redmine.issue.filter(status_id='open') # We might need specific status ID
        
        candidates = []
        for issue in issues:
            if issue.status.name != "Waiting for client":
                continue
            
            # Check last update time
            updated_on = datetime.strptime(issue.updated_on, "%Y-%m-%dT%H:%M:%SZ") # Verify format
            if datetime.utcnow() - updated_on < timedelta(days=2):
                continue

            # Check last journal/note
            # Fetch full issue to get journals
            full_issue = self.redmine.issue.get(issue.id, include=['journals'])
            journals = full_issue.journals
            
            if not journals:
                continue

            # Sort journals by id desc or date? They are usually chronological.
            last_journal = journals[-1]
            
            # Check if last note was by me
            if last_journal.user.id == user.id:
                 candidates.append({
                     "id": issue.id,
                     "subject": issue.subject,
                     "updated_on": issue.updated_on,
                     "last_note": last_journal.notes
                 })
        
        return candidates

    def bump_ticket(self, issue_id: int):
        # Post a follow up using the shared post_note logic to ensure email is triggered
        note = "Olá, tudo bem? Há algum retorno?"
        return self.post_note(issue_id, note, send_email=True)

    def upload_file(self, file_obj, filename: str, content_type: str):
        """Upload a file-like object to Redmine and return the token"""
        try:
            # Redmine API expects a file stream
            # We can use the internal _upload_file method or similar from python-redmine
            # Or just use the standard upload method if it accepts file-like objects
            
            # According to docs/source, redmine.upload(file) works if file is a file path or file-like object
            # But we need to ensure it has a read method.
            
            # Using python-redmine's upload:
            # It returns a dict with 'id' and 'token'
            uploaded_file = self.redmine.upload(file_obj)
            return {
                "token": uploaded_file['token'],
                "filename": filename,
                "content_type": content_type
            }
        except Exception as e:
            print(f"Error uploading file {filename}: {e}")
            return None

    def post_note(self, issue_id: int, note: str, send_email: bool = True, uploads: list = None):
        import requests
        import json
        
        # We use raw requests here because python-redmine likely nests custom parameters
        # inside the 'issue' object, but the Helpdesk plugin expects 'helpdesk' as a sibling.
        
        url = f"{self.url}/issues/{issue_id}.json"
        
        payload = {
            "issue": {
                "notes": note,
                "private_notes": False,
                "uploads": uploads if uploads else []
            },
            "helpdesk": {
                "is_send_mail": 1 if send_email else 0
            }
        }
        
        headers = {
            "X-Redmine-API-Key": self.key,
            "Content-Type": "application/json"
        }
        
        try:
            response = requests.put(url, headers=headers, json=payload, timeout=10)
            if response.status_code in [200, 204]:
                print(f"Posted note to ticket {issue_id}: {note} (Email: {send_email})")
                return True
            else:
                print(f"Failed to post note: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"Error posting note: {e}")
            return False

    def get_ticket_details(self, issue_id: int):
        """Fetch full ticket details with all journals"""
        try:
            issue = self.redmine.issue.get(issue_id, include=['journals'])
            journals = list(getattr(issue, 'journals', []))
            
            notes_history = []
            for j in journals:
                if hasattr(j, 'notes') and j.notes:
                    notes_history.append({
                        "author": getattr(j.user, 'name', 'Unknown'),
                        "created_on": j.created_on,
                        "notes": j.notes
                    })
            
            return {
                "id": issue.id,
                "subject": issue.subject,
                "description": getattr(issue, 'description', ''),
                "status": issue.status.name,
                "history": notes_history
            }
        except Exception as e:
            print(f"Error fetching details for {issue_id}: {e}")
            return None

    def generate_reply(self, issue_id: int, current_draft: str = ""):
        """Generate AI reply using Groq"""
        import requests
        
        ticket = self.get_ticket_details(issue_id)
        if not ticket:
            return "Erro ao buscar detalhes do ticket."

        groq_api_key = os.getenv("GROQ_API_KEY")
        if not groq_api_key:
            return "ERRO: Chave de API Groq não configurada."

        # Construct context
        context = f"""
        Ticket Information:
        Subject: {ticket['subject']}
        Description: {ticket['description']}
        
        Recent History (Last 5 notes):
        """
        for note in ticket['history'][-5:]:
            context += f"\\n[{note['author']}]: {note['notes']}"

        system_prompt = """
        You are a helpful customer support assistant for a Redmine ticket system.
        Your goal is to draft a professional, polite, and helpful reply in Portuguese (Brazil).
        
        If the user provides a draft, refine it to be more professional.
        If the user provides no draft, generate a logical follow-up status check or answer based on the conversation history.
        
        Keep it concise (1-2 paragraphs max).
        Do NOT include placeholders like [Your Name], just sign as 'Atenciosamente, Equipe Brobot'.
        """

        user_prompt = f"""
        Context:
        {context}

        User Draft: {current_draft if current_draft else "(None - Please generate a follow-up)"}
        """

        try:
            response = requests.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {groq_api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "llama-3.3-70b-versatile",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": 0.7
                },
                timeout=10
            )
            
            if response.status_code == 200:
                return response.json()['choices'][0]['message']['content']
            else:
                return f"Erro na API Groq: {response.text}"
                
        except Exception as e:
            return f"Erro ao chamar AI: {str(e)}"

    def get_my_action_required(self):
        # Tickets assigned to current user and not closed
        user = self.get_current_user()
        issues = self.redmine.issue.filter(assigned_to_id=user.id, status_id='open')
        
        action_required = []
        for issue in issues:
             # Basic filter: assigned to me
             # Optionally: check if I was the last one to reply? 
             # Commonly "Action Required" means it's assigned to me.
             action_required.append({
                 "id": issue.id,
                 "subject": issue.subject,
                 "status": issue.status.name,
                 "priority": issue.priority.name,
                 "updated_on": issue.updated_on
             })
        return action_required

    def get_kanban_data(self):
        try:
            user = self.get_current_user()
            print(f"Fetching issues for user: {user.firstname} {user.lastname} (ID: {user.id} - Type: {type(user.id)})")
            
            # Fetch open issues with limit 
            # We restore the filter but keep debugs
            all_open = self.redmine.issue.filter(status_id='open', assigned_to_id=user.id, limit=100)
            
            print(f"DEBUG: Filtered fetch returned {len(all_open)} tickets.")
            
            action_required = []
            waiting_return = []
            followup_needed = []
            
            now = datetime.utcnow()
            
            for issue in all_open:
                try:
                    # Fetch full issue to get journals (Essential for Last Responder logic)
                    full_issue = self.redmine.issue.get(issue.id, include=['journals'])
                    # Convert to list to support negative indexing [-1]
                    journals = list(getattr(full_issue, 'journals', []))
                    
                    last_note_by_me = False
                    last_note_content = ""
                    
                    if journals and len(journals) > 0:
                        last_journal = journals[-1]
                        if hasattr(last_journal, 'user') and last_journal.user.id == user.id:
                            last_note_by_me = True
                        last_note_content = getattr(last_journal, 'notes', '')
                    
                    if isinstance(issue.updated_on, str):
                        updated_on = datetime.strptime(issue.updated_on, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
                    else:
                        # Ensure it's timezone aware
                        updated_on = issue.updated_on
                        if updated_on.tzinfo is None:
                             updated_on = updated_on.replace(tzinfo=timezone.utc)
                    
                    # Use UTC for "now" to match Redmine's stored UTC times, 
                    # but the diff will be correct regardless of timezone as long as both are aware.
                    now = datetime.now(timezone.utc)
                        
                    days_since_update = (now - updated_on).days
                    is_old = (now - updated_on) >= timedelta(days=2)

                    # DEBUG: detailed printing
                    assigned_to_id = getattr(issue.assigned_to, 'id', 'None') if hasattr(issue, 'assigned_to') else 'None'
                    assigned_to_name = getattr(issue.assigned_to, 'name', 'None') if hasattr(issue, 'assigned_to') else 'None'
                    print(f"DEBUG: Checking Issue {issue.id} | Assigned: {assigned_to_name}({assigned_to_id}) vs Me({user.id})")

                    if str(assigned_to_id) != str(user.id):
                         # print(f"DEBUG: Skipping {issue.id} - Not assigned to me")
                         continue

                    ticket_data = {
                        "id": issue.id,
                        "subject": issue.subject,
                        "status": issue.status.name,
                        "priority": getattr(issue.priority, 'name', 'Normal'),
                        "description": getattr(issue, 'description', ''),
                        "updated_on": issue.updated_on,
                        "last_note": last_note_content,
                        "last_note_author": getattr(last_journal.user, 'name', 'Desconhecido') if last_note_by_me or (journals and len(journals) > 0 and (last_journal := journals[-1])) else 'Desconhecido'
                    }

                    # 1. Action Required: Last answer NOT by me (or no notes)
                    if not last_note_by_me:
                        print(f"DEBUG: Issue {issue.id} -> Action Required (Last note not by me)")
                        action_required.append(ticket_data)
                        continue

                    # 2. Waiting Return: Last answer BY me AND < 2 days
                    if last_note_by_me and not is_old:
                        print(f"DEBUG: Issue {issue.id} -> Waiting Return (Last note by me, recent)")
                        waiting_return.append(ticket_data)
                        continue

                    # 3. Follow-up Needed: Last answer BY me AND >= 2 days
                    if last_note_by_me and is_old:
                        print(f"DEBUG: Issue {issue.id} -> Follow-up Needed (Last note by me, old)")
                        followup_needed.append(ticket_data)
                        continue

                except Exception as e:
                    print(f"Error processing issue {issue.id}: {e}")
                    continue

            print(f"Found {len(action_required)} action required, {len(waiting_return)} waiting return, {len(followup_needed)} followup needed")
            
            return {
                "action_required": action_required,
                "waiting_return": waiting_return,
                "followup_needed": followup_needed
            }
        except Exception as e:
            print(f"Error in get_kanban_data: {e}")
            return {
                "action_required": [],
                "waiting_return": [],
                "followup_needed": []
            }


