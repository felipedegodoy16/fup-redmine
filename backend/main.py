from fastapi import FastAPI, HTTPException, UploadFile, File
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from redmine_service import RedmineService
from typing import List, Optional
import json
import os
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()


app = FastAPI()

# Configure CORS - Allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

redmine_service = None

@app.on_event("startup")
def startup_event():
    global redmine_service
    try:
        redmine_service = RedmineService()
    except Exception as e:
        print(f"Failed to initialize RedmineService: {e}")

@app.get("/")
def read_root():
    return {"status": "ok", "service": "Redmine Automation"}

@app.get("/api/candidates")
def get_candidates():
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    try:
        # Just return the list of candidates
        return redmine_service.check_candidates()
    except Exception as e:
        print(f"Error fetching candidates: {e}")
        return []

@app.post("/api/bump/{issue_id}")
def bump_ticket(issue_id: int):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    try:
        success = redmine_service.bump_ticket(issue_id)
        return {"success": success, "message": f"Ticket {issue_id} bumped successfully"}
    except Exception as e:
        print(f"Error bumping ticket {issue_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class UploadData(BaseModel):
    token: str
    filename: str
    content_type: str

class ReplyRequest(BaseModel):
    note: str
    send_email: bool = True
    uploads: List[UploadData] = []
    status_id: Optional[int] = None
    done_ratio: Optional[int] = None

class CreateIssueRequest(BaseModel):
    project_id: int
    subject: str
    description: str = ""
    assignee_id: Optional[int] = None
    watcher_user_ids: List[int] = []
    parent_issue_id: Optional[int] = None


@app.post("/api/reply/{issue_id}")
def reply_ticket(issue_id: int, request: ReplyRequest):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    try:
        uploads_list = [u.dict() for u in request.uploads]
        success = redmine_service.post_note(
            issue_id, 
            request.note, 
            request.send_email, 
            uploads=uploads_list, 
            status_id=request.status_id,
            done_ratio=request.done_ratio
        )
        return {"success": success, "message": f"Reply posted to ticket {issue_id}"}
    except Exception as e:
        print(f"Error posting reply to {issue_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    
    # We need a file-like object. UploadFile.file is a SpooledTemporaryFile
    token_data = redmine_service.upload_file(file.file, file.filename, file.content_type)
    
    if not token_data:
        raise HTTPException(status_code=500, detail="Failed to upload file to Redmine")
    
    return token_data

@app.get("/api/ticket/{issue_id}")
def get_ticket_details(issue_id: int):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    details = redmine_service.get_ticket_details(issue_id)
    if not details:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return details

class AIRequest(BaseModel):
    draft: str = ""

@app.post("/api/ai/assist/{issue_id}")
def ai_assist(issue_id: int, request: AIRequest):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    suggestion = redmine_service.generate_reply(issue_id, request.draft)
    return {"suggestion": suggestion}

@app.post("/api/trigger")
def trigger_automation(dry_run: bool = False):

    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    
    candidates = redmine_service.check_candidates()
    processed = []
    
    # Load history
    history = []
    if os.path.exists("history.json"):
        with open("history.json", "r") as f:
            history = json.load(f)

    for candidate in candidates:
        try:
            if not dry_run:
                # Check if recently bumped to avoid spam (optional, but good safety)
                # For now, we trust check_candidates logic (2 days since last update)
                redmine_service.bump_ticket(candidate['id'])
                action_text = "Follow-up sent"
            else:
                action_text = "Dry Run: Follow-up would be sent"
            
            record = {
                "id": candidate['id'],
                "subject": candidate['subject'],
                "timestamp": datetime.now().isoformat(),
                "action": action_text
            }
            processed.append(record)
            if not dry_run:
                 history.insert(0, record) # Prepend
        except Exception as e:
            print(f"Error processing {candidate['id']}: {e}")
    
    # Save history only if not dry run
    if not dry_run:
        with open("history.json", "w") as f:
            json.dump(history, f, indent=2)

    return {"processed": processed, "count": len(processed)}


@app.get("/api/history")
def get_history():
    if os.path.exists("history.json"):
        with open("history.json", "r") as f:
            return json.load(f)
    return []

@app.get("/api/action-required")
def get_action_required():
    if not redmine_service:
         raise HTTPException(status_code=500, detail="Redmine service not initialized")
    try:
        return redmine_service.get_my_action_required()
    except Exception as e:
        print(f"Error fetching action items: {e}")
        return []

@app.get("/api/kanban")
def get_kanban_data():
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    try:
        return redmine_service.get_kanban_data()
    except Exception as e:
        print(f"Error fetching kanban data: {e}")
        return {"action_required": [], "waiting_return": [], "followup_needed": [], "escalated": []}

@app.get("/api/statuses")
def get_statuses():
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    return redmine_service.get_statuses()

@app.get("/api/users")
def get_users():
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    return redmine_service.get_users()

@app.get("/api/issues/open")
def get_open_tasks(q: Optional[str] = None):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    return redmine_service.get_open_tasks(query=q)

@app.get("/api/projects")
def get_projects():
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    return redmine_service.get_projects()

@app.get("/api/ticket/{issue_id}/preview")
def get_ticket_preview(issue_id: int):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    try:
        # We can just use the existing get_ticket_details but it might be heavy if there's huge history
        # A lightweight version would be better, but let's reuse for now, or just fetch the issue
        issue = redmine_service.redmine.issue.get(issue_id)
        return {
            "id": issue.id,
            "subject": issue.subject,
            "status": issue.status.name if hasattr(issue, 'status') else 'Unknown'
        }
    except Exception as e:
        raise HTTPException(status_code=404, detail="Ticket not found or accessible")

@app.post("/api/issues")
def create_issue(request: CreateIssueRequest):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    
    result = redmine_service.create_issue(
        project_id=request.project_id,
        subject=request.subject,
        description=request.description,
        assignee_id=request.assignee_id,
        watcher_user_ids=request.watcher_user_ids,
        parent_issue_id=request.parent_issue_id
    )
    
    if not result.get("success"):
        raise HTTPException(status_code=500, detail=result.get("error", "Unknown error"))
    
    return {"message": "Issue created successfully", "issue_id": result["issue_id"]}

class RelationRequest(BaseModel):
    issue_to_id: int
    relation_type: str = "relates"

@app.post("/api/ticket/{issue_id}/relations")
def create_relation(issue_id: int, request: RelationRequest):
    if not redmine_service:
        raise HTTPException(status_code=500, detail="Redmine service not initialized")
    
    try:
        relation = redmine_service.redmine.issue_relation.create(
            issue_id=issue_id,
            issue_to_id=request.issue_to_id,
            relation_type=request.relation_type
        )
        return {"success": True, "relation_id": relation.id}
    except Exception as e:
        print(f"Error creating relation: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


