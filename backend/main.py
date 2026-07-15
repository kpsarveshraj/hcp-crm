from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import database, models, schemas
from agent import compiled_agent, tool_log_interaction
from fastapi import HTTPException
import traceback
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
import traceback

models.Base.metadata.create_all(bind=database.engine)
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/chat")
async def handle_agent_chat(payload: schemas.ChatPayload):
    try:
        print("\n--- 📥 [STEP 1] INCOMING REQUEST FROM FRONTEND ---")
        
        # Safely convert Pydantic model to dict
        if hasattr(payload.current_state, "model_dump"):
            state_dict = payload.current_state.model_dump()
        else:
            state_dict = payload.current_state.dict()
            
        def ensure_list(val):
            if val is None: 
                return []
            if isinstance(val, str): 
                return [val] if val.strip() else []
            return list(val)

        # Build clean input state
        extracted_state = {
            "hcp_name": state_dict.get("hcp_name", "") or "",
            "interaction_type": state_dict.get("interaction_type", "Meeting") or "Meeting",
            "date": state_dict.get("date", "") or "",
            "time": state_dict.get("time", "") or "",
            "attendees": ensure_list(state_dict.get("attendees")),
            "topics_discussed": ensure_list(state_dict.get("topics_discussed")),
            "materials_provided": ensure_list(state_dict.get("materials_provided")),
            "sentiment": state_dict.get("sentiment", "Neutral") or "Neutral",
            "outcomes": state_dict.get("outcomes", "") or "",
            "follow_up_action": state_dict.get("follow_up_action", "") or "",
            "ai_suggestions": ensure_list(state_dict.get("ai_suggestions")),
        }

        initial_state = {
            **extracted_state,
            "latest_message": payload.message,
            "action_taken": "",
            "current_state": extracted_state 
        }
        
        print("--- ⚙️ [STEP 2] INVOKING LANGGRAPH COMPILED AGENT ---")
        final_state = compiled_agent.invoke(initial_state)
        print("--- 📤 [STEP 3] LANGGRAPH COMPLETED SUCCESSFULLY ---")

        # 🧠 CRITICAL PROTECTION: Re-verify every field to ensure no `None` values break the schema
        response_data = {
            "hcp_name": str(final_state.get("hcp_name") or ""),
            "interaction_type": str(final_state.get("interaction_type") or "Meeting"),
            "date": str(final_state.get("date") or ""),
            "time": str(final_state.get("time") or ""),
            "attendees": ensure_list(final_state.get("attendees")),
            "topics_discussed": ensure_list(final_state.get("topics_discussed")),
            "materials_provided": ensure_list(final_state.get("materials_provided")),
            "sentiment": str(final_state.get("sentiment") or "Neutral"),
            "outcomes": str(final_state.get("outcomes") or ""),
            "follow_up_action": str(final_state.get("follow_up_action") or ""),
            "ai_suggestions": ensure_list(final_state.get("ai_suggestions")),
            "latest_message": str(payload.message),
            "action_taken": str(final_state.get("action_taken") or "")
        }
        
        # Force a native JSON response type to bypass automatic Pydantic middleware validation drops
        return JSONResponse(status_code=200, content=response_data)
        
    except Exception as e:
        print("\n❌ --- SERVER ERROR TRACEBACK --- ❌")
        print(f"Error Message Details: {str(e)}")
        traceback.print_exc()
        return JSONResponse(
            status_code=500, 
            content={"detail": f"Internal Graph Error: {str(e)}"}
        )
@app.post("/api/log")
async def commit_log_interaction(state: schemas.InteractionStateSchema):
    try:
        if hasattr(state, "model_dump"):
            data = state.model_dump()
        else:
            data = state.dict()
        result = tool_log_interaction(data)
        return {"status": "success", "detail": result.get("action_taken", "Logged successfully")}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))