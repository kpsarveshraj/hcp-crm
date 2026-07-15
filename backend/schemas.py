# 📂 Add this to the very bottom of backend/schemas.py
from pydantic import BaseModel
from typing import List, Optional

# 1. First, make sure your core interaction state schema exists
class InteractionStateSchema(BaseModel):
    hcp_name: str = ""
    interaction_type: str = "Meeting"
    date: str = ""
    time: str = ""
    attendees: List[str] = []
    topics_discussed: List[str] = []
    materials_provided: List[str] = []
    sentiment: str = "Neutral"
    outcomes: str = ""
    follow_up_action: str = ""
    ai_suggestions: List[str] = []
    latest_message: str = ""
    action_taken: str = ""

# 2. 💡 ADD THIS EXACT PAYLOAD SCHEMA FOR THE CHAT ENDPOINT
class ChatPayload(BaseModel):
    message: str
    current_state: InteractionStateSchema