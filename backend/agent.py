import os
import json
from datetime import datetime
from typing import TypedDict, List, Optional, Any  # Added Any for structural safety
from langgraph.graph import StateGraph, END
from groq import Groq
from database import SessionLocal
from models import HCPInteraction

groq_client = Groq(api_key=os.getenv("GROQ_API_KEY", "mock-key-for-now"))

# --- 📐 Fix 1: Add 'current_state' to the Graph State Blueprint ---
class AgentState(TypedDict):
    id: Optional[int]
    hcp_name: Optional[str]
    interaction_type: Optional[str]
    date: Optional[str]
    time: Optional[str]
    attendees: List[str]
    topics_discussed: List[str]
    materials_provided: List[str]
    sentiment: Optional[str]
    outcomes: Optional[str]
    follow_up_action: Optional[str]
    ai_suggestions: List[str]
    latest_message: str
    action_taken: str
    current_state: Optional[dict]  # 👈 CRITICAL: LangGraph needs this declaration to allow the frontend key inside the channel!

# --- 💾 Database Persistence Tools ---

def tool_log_interaction(state: dict) -> dict:
    db = SessionLocal()
    try:
        db_interaction = HCPInteraction(
            hcp_name=state.get("hcp_name"),
            interaction_type=state.get("interaction_type"),
            date=state.get("date"),
            time=state.get("time"),
            attendees=state.get("attendees") or [],
            topics_discussed=state.get("topics_discussed") or [],
            materials_provided=state.get("materials_provided") or [],
            sentiment=state.get("sentiment"),
            outcomes=state.get("outcomes"),
            follow_up_action=state.get("follow_up_action"),
            ai_suggestions=state.get("ai_suggestions") or []
        )
        db.add(db_interaction)
        db.commit()
        db.refresh(db_interaction)
        return {"action_taken": f"Logged with ID {db_interaction.id}"}
    except Exception as e:
        return {"action_taken": f"Error logging: {str(e)}"}
    finally:
        db.close()

def tool_edit_interaction(state: dict, record_id: int) -> dict:
    db = SessionLocal()
    try:
        record = db.query(HCPInteraction).filter(HCPInteraction.id == record_id).first()
        if record:
            record.hcp_name = state.get("hcp_name", record.hcp_name)
            record.interaction_type = state.get("interaction_type", record.interaction_type)
            record.sentiment = state.get("sentiment", record.sentiment)
            record.outcomes = state.get("outcomes", record.outcomes)
            db.commit()
            return {"action_taken": f"Updated ID {record_id}."}
        return {"action_taken": "Record not found."}
    except Exception as e:
        return {"action_taken": f"Error updating: {str(e)}"}
    finally:
        db.close()

# --- 🧠 Downstream Extraction Pipeline Tools ---

def tool_fetch_hcp_profile(hcp_name: str) -> list:
    name = hcp_name or "Unknown"
    return [f"Insight: {name} focuses heavily on clinical trial efficacy markers."]

def tool_analyze_sentiment(outcomes_text: str) -> str:
    text = (outcomes_text or "").lower()
    if any(w in text for w in ["impressed", "excellent", "positive", "great"]):
        return "Positive"
    elif any(w in text for w in ["disappointed", "negative", "issue", "concern"]):
        return "Negative"
    return "Neutral"

def tool_schedule_follow_up(action_text: str) -> str:
    action = action_text or "No follow up specified."
    return f"[AUTO-TIMELINE]: {action}"

# --- 🎛️ Functional LangGraph Node ---

def processing_node(state: AgentState) -> dict:
    # 📥 Fetch current state directly safely checking for key string wrappers
    client_state = state.get("current_state", {})
    if not isinstance(client_state, dict):
        client_state = {}

    # Setup core properties merging tracking logs cleanly
   # --- 🎛️ Functional LangGraph Node (UPDATED) ---

    # Setup core properties merging tracking logs cleanly
    updates = {
        "hcp_name": client_state.get("hcp_name") or state.get("hcp_name") or "",
        "interaction_type": client_state.get("interaction_type") or state.get("interaction_type") or "Meeting",
        "date": client_state.get("date") or state.get("date") or "",
        "time": client_state.get("time") or state.get("time") or "",
        "attendees": client_state.get("attendees") or state.get("attendees") or [],
        "topics_discussed": client_state.get("topics_discussed") or state.get("topics_discussed") or [],
        "materials_provided": client_state.get("materials_provided") or state.get("materials_provided") or [],
        "sentiment": client_state.get("sentiment") or state.get("sentiment") or "Neutral",
        "outcomes": client_state.get("outcomes") or state.get("outcomes") or "",
        "follow_up_action": client_state.get("follow_up_action") or state.get("follow_up_action") or "",
        "ai_suggestions": client_state.get("ai_suggestions") or state.get("ai_suggestions") or [],
        "latest_message": state.get("latest_message") or "",
        "action_taken": ""
    }
    
    msg_lower = (state.get("latest_message") or "").lower()
    is_edit_command = any(keyword in msg_lower for keyword in ["change", "correct", "update", "fix", "set", "remove"])

    # 💡 FIX 1: Explicit instruction telling the LLM to build array strings for the lists
    system_prompt = (
        "You are an expert Life Sciences AI assistant tracking an active dashboard.\n"
        f"Current state on screen: {json.dumps(client_state)}\n\n"
        "Parse the user's message. If the user tells you to change, edit, or remove a value, modify only that specific field "
        "and leave everything else alone. If it's a new interaction, extract all relevant values.\n\n"
        "You must extract and output EXACTLY these JSON keys:\n"
        "1. 'hcp_name' (string)\n"
        "2. 'interaction_type' (must be 'Meeting', 'Call', or 'Email')\n"
        "3. 'date' (YYYY-MM-DD or string)\n"
        "4. 'time' (string)\n"
        "5. 'outcomes' (string summary of what happened)\n"
        "6. 'follow_up_action' (string showing next steps)\n"
        "7. 'attendees' (array of strings, e.g., other medical professionals present)\n"
        "8. 'topics_discussed' (array of strings, e.g., clinical guidelines, side effects, data)\n"
        "9. 'materials_provided' (array of strings, e.g., clinical briefs, brochures, PDFs)\n\n"
        "Return ONLY a clean JSON object structure matching these exact keys."
    )
    
    try:
        response = groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": state.get("latest_message", "")}
            ],
            response_format={"type": "json_object"},
            temperature=0.1
        )
        
        raw_content = response.choices[0].message.content.strip()
        extracted = json.loads(raw_content)
        
        # 💡 FIX 2: Process simple text variables
        for key in ["hcp_name", "interaction_type", "date", "time", "outcomes", "follow_up_action"]:
            if key in extracted and extracted[key]:
                updates[key] = extracted[key]

        # 💡 FIX 3: Process list merging logic safely without throwing tracebacks
        def safe_merge_list(existing_list, incoming_items):
            if not isinstance(existing_list, list): existing_list = []
            if not isinstance(incoming_items, list): incoming_items = []
            
            # If the user is telling us to change/override, let the new state take precedence,
            # otherwise cleanly merge incoming items without introducing duplicates
            if is_edit_command:
                return incoming_items if incoming_items else existing_list
                
            combined = list(existing_list) + [item for item in incoming_items if item not in existing_list]
            return [str(x).strip() for x in combined if str(x).strip()]

        updates["attendees"] = safe_merge_list(updates["attendees"], extracted.get("attendees"))
        updates["topics_discussed"] = safe_merge_list(updates["topics_discussed"], extracted.get("topics_discussed"))
        updates["materials_provided"] = safe_merge_list(updates["materials_provided"], extracted.get("materials_provided"))
                
    except Exception as e:
        print(f"\n❌ CRITICAL LLM EXTRACTION FAILURE: {str(e)}")
        raise RuntimeError(f"Groq/LLM Node Failed: {str(e)}")
    
    if not updates.get("date"):
        updates["date"] = datetime.today().strftime('%Y-%m-%d')

    # Execute analytics elements smoothly
    extracted_outcomes = updates.get("outcomes") or ""
    extracted_hcp = updates.get("hcp_name") or ""
    extracted_action = updates.get("follow_up_action") or ""

    updates["sentiment"] = tool_analyze_sentiment(extracted_outcomes)
    updates["ai_suggestions"] = tool_fetch_hcp_profile(extracted_hcp)
    
    if extracted_action and not extracted_action.startswith("[AUTO-TIMELINE]"):
        updates["follow_up_action"] = tool_schedule_follow_up(extracted_action)

    # 🧼 Ensure we return current_state back to keep LangGraph execution pipeline happy
    updates["current_state"] = client_state
    return updates

# --- 🚀 Graph Configuration ---

workflow = StateGraph(AgentState)
workflow.add_node("process_input", processing_node)
workflow.set_entry_point("process_input")
workflow.add_edge("process_input", END)
compiled_agent = workflow.compile()