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

    def get_statuses(self):
        try:
            statuses = self.redmine.issue_status.all()
            return [{"id": s.id, "name": s.name} for s in statuses]
        except Exception as e:
            print(f"Error fetching statuses: {e}")
            return []

    def get_users(self):
        try:
            # Most non-admin users cannot call self.redmine.user.all() (Forbidden 403)
            # Strategy: Fetch users from all visible projects via memberships
            projects = self.redmine.project.all()
            unique_users = {}
            
            for project in projects:
                try:
                    memberships = self.redmine.project_membership.filter(project_id=project.id)
                    for m in memberships:
                        if hasattr(m, 'user'):
                            unique_users[m.user.id] = getattr(m.user, 'name', f"User #{m.user.id}")
                except Exception as proj_err:
                    print(f"Error fetching members for project {project.id}: {proj_err}")
            
            return [{"id": uid, "name": name} for uid, name in unique_users.items()]
        except Exception as e:
            print(f"Error fetching users: {e}")
            return []

    def get_projects(self):
        try:
            projects = self.redmine.project.all()
            return [{"id": p.id, "name": p.name} for p in projects]
        except Exception as e:
            print(f"Error fetching projects: {e}")
            return []

    def create_issue(self, project_id: int, subject: str, description: str, assignee_id: int = None, watcher_user_ids: list = None, parent_issue_id: int = None):
        try:
            issue_data = {
                'project_id': project_id,
                'subject': subject,
                'description': description
            }
            if assignee_id:
                issue_data['assigned_to_id'] = assignee_id
            if watcher_user_ids:
                issue_data['watcher_user_ids'] = watcher_user_ids
            if parent_issue_id:
                issue_data['parent_issue_id'] = parent_issue_id
            
            issue = self.redmine.issue.create(**issue_data)
            return {"success": True, "issue_id": issue.id}
        except Exception as e:
            print(f"Error creating issue: {e}")
            return {"success": False, "error": str(e)}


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

    def post_note(self, issue_id: int, note: str, send_email: bool = True, uploads: list = None, status_id: int = None, done_ratio: int = None, due_date: str = None):
        import requests
        import json
        
        # We use raw requests here because python-redmine likely nests custom parameters
        # inside the 'issue' object, but the Helpdesk plugin expects 'helpdesk' as a sibling.
        
        url = f"{self.url}/issues/{issue_id}.json"
        
        issue_payload = {
            "notes": note,
            "private_notes": False,
            "uploads": uploads if uploads else []
        }
        
        if status_id is not None:
            issue_payload["status_id"] = status_id

        if done_ratio is not None:
            issue_payload["done_ratio"] = done_ratio

        if due_date is not None:
            issue_payload["due_date"] = due_date

        payload = {
            "issue": issue_payload,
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
            issue = self.redmine.issue.get(issue_id, include=['journals', 'children', 'relations'])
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
                "done_ratio": getattr(issue, 'done_ratio', 0),
                "due_date": getattr(issue, 'due_date', None),
                "parent": {"id": issue.parent.id, "subject": getattr(issue.parent, 'subject', f"Task #{issue.parent.id}")} if hasattr(issue, 'parent') else None,
                "children": [{"id": child.id, "subject": getattr(child, 'subject', f"Task #{child.id}")} for child in getattr(issue, 'children', [])],
                "relations": [{"id": rel.issue_to_id if rel.issue_id == issue.id else rel.issue_id, "relation_type": getattr(rel, 'relation_type', 'relates')} for rel in getattr(issue, 'relations', [])],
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
            escalated = []
            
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
                        "due_date": getattr(issue, 'due_date', None),
                        "last_note": last_note_content,
                        "last_note_author": getattr(last_journal.user, 'name', 'Desconhecido') if last_note_by_me or (journals and len(journals) > 0 and (last_journal := journals[-1])) else 'Desconhecido'
                    }

                    # 0. Escalated Tasks: Status name contains "escalated"
                    if issue.status.name and "escalat" in issue.status.name.lower():
                        print(f"DEBUG: Issue {issue.id} -> Escalated")
                        escalated.append(ticket_data)
                        continue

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

            print(f"Found {len(action_required)} action required, {len(waiting_return)} waiting return, {len(followup_needed)} followup needed, {len(escalated)} escalated")
            
            return {
                "action_required": action_required,
                "waiting_return": waiting_return,
                "followup_needed": followup_needed,
                "escalated": escalated
            }
        except Exception as e:
            print(f"Error in get_kanban_data: {e}")
            return {
                "action_required": [],
                "waiting_return": [],
                "followup_needed": [],
                "escalated": []
            }

    def get_open_tasks(self, query: str = None):
        try:
            # If query is a number, try to fetch specific issue
            if query and query.isdigit():
                try:
                    i = self.redmine.issue.get(int(query))
                    return [{"id": i.id, "subject": i.subject, "status": i.status.name}]
                except:
                    pass # Fallback to search if ID not found

            # Fetch open issues filtered by subject if query provided
            params = {'status_id': 'open', 'sort': 'updated_on:desc', 'limit': 20}
            if query:
                # Redmine API 'subject' filter is ~ (contains)
                params['subject'] = f"~{query}"
            
            issues = self.redmine.issue.filter(**params)
            return [{"id": i.id, "subject": i.subject, "status": i.status.name} for i in issues]
        except Exception as e:
            print(f"Error fetching open tasks: {e}")
            return []


