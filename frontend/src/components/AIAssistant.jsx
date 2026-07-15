import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { processChatMessage } from '../features/interactionSlice';

export default function AIAssistant() {
  const [input, setInput] = useState('');
  const [chatHistory, setChatHistory] = useState([]); // 📜 Local state to keep track of conversational thread views
  
  const dispatch = useDispatch();
  
  // 1. Get the current interaction state from Redux
  const interactionState = useSelector((state) => state.interaction);

  // 📝 Automatically push a log to history when the engine successfully finishes updating fields
  useEffect(() => {
    if (interactionState.status === 'succeeded' && interactionState.outcomes) {
      // Avoid duplicating identical updates in the log stream
      const systemMessage = `✅ Form Synced: Handled update for ${interactionState.hcp_name || 'HCP'}`;
      setChatHistory((prev) => {
        if (prev.includes(systemMessage)) return prev;
        return [...prev, systemMessage];
      });
    }
  }, [interactionState.status, interactionState.hcp_name]);

  // 📂 Inside your AIAssistant.jsx handleSend function

const handleSend = async () => {
  if (!input.trim()) return;
  
  const userMessage = input.trim();
  setChatHistory((prev) => [...prev, `👤 User: ${userMessage}`]);
  setInput(''); 

  // 🧼 PURE DATA ONLY: Keep fields clean so Pydantic validation doesn't reject it
  const sanitizedState = {
    hcp_name: interactionState.hcp_name || "",
    interaction_type: interactionState.interaction_type || "Meeting",
    date: interactionState.date || "",
    time: interactionState.time || "",
    attendees: Array.isArray(interactionState.attendees) ? interactionState.attendees : [],
    topics_discussed: Array.isArray(interactionState.topics_discussed) ? interactionState.topics_discussed : [],
    materials_provided: Array.isArray(interactionState.materials_provided) ? interactionState.materials_provided : [],
    sentiment: interactionState.sentiment || "Neutral",
    outcomes: interactionState.outcomes || "",
    follow_up_action: interactionState.follow_up_action || "",
    ai_suggestions: Array.isArray(interactionState.ai_suggestions) ? interactionState.ai_suggestions : []
    // ❌ DO NOT place 'latest_message' or 'action_taken' inside this block!
  };

  try {
    // 🚀 Dispatch cleanly to the backend endpoint thunk
    await dispatch(processChatMessage({ 
      message: userMessage, 
      current_state: sanitizedState 
    })).unwrap();
    
  } catch (err) {
    console.error("Redux sync error:", err);
    setChatHistory((prev) => [...prev, `❌ System Error: Could not parse state change request.`]);
  }
};

  return (
    <div className="ai-assistant-container" style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px', maxWidth: '500px' }}>
      <div>
        <h3>✨ AI Assistant Screen</h3>
        <p className="helper-text" style={{ fontSize: '12px', color: '#666' }}>
          Type or dictate naturally here (e.g., "Met Dr. Smith, discussed efficacy, sentiment altered positive...")
        </p>
        
        {/* 📜 Conversational Log View Feed Box */}
        <div className="chat-area" style={{ height: '200px', overflowY: 'auto', border: '1px solid #eee', padding: '10px', margin: '10px 0', borderRadius: '4px', background: '#f9f9f9' }}>
          {chatHistory.length === 0 && (
            <div style={{ color: '#aaa', fontStyle: 'italic', fontSize: '13px', textAlign: 'center', marginTop: '70px' }}>
              No chat logs synchronized yet. Enter your summary below!
            </div>
          )}
          {chatHistory.map((msg, index) => (
            <div key={index} style={{ margin: '6px 0', fontSize: '13px', color: msg.startsWith('👤') ? '#0066cc' : msg.startsWith('❌') ? '#cc0000' : '#228b22' }}>
              {msg}
            </div>
          ))}
          
          {/* ⏳ Visual Indicator showing when backend thread engine is processing */}
          {interactionState.status === 'loading' && (
            <div className="spinner" style={{ color: '#ff8c00', fontWeight: 'bold', fontSize: '12px', margin: '8px 0' }}>
              ⏳ LangGraph Engine Processing...
            </div>
          )}
        </div>
      </div>
      
      {/* 📥 Text Area and Sync Execution Action Triggers */}
      <div className="input-row" style={{ display: 'flex', gap: '8px' }}>
        <input 
          type="text" 
          value={input} 
          onChange={(e) => setInput(e.target.value)} 
          placeholder={interactionState.status === 'loading' ? "Processing your sync..." : "Type conversation summaries here..."}
          disabled={interactionState.status === 'loading'}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()} 
          style={{ flexGrow: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button 
          onClick={handleSend}
          disabled={interactionState.status === 'loading' || !input.trim()}
          style={{ padding: '8px 16px', background: '#0066cc', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          Sync
        </button>
      </div>
      
      {/* ⚠ Error Warning Component Block */}
      {interactionState.error && (
        <div style={{ background: '#ffe6e6', color: '#cc0000', padding: '8px', borderRadius: '4px', marginTop: '10px', fontSize: '12px' }}>
          <strong>Sync Error:</strong> {interactionState.error}
        </div>
      )}
    </div>
  );
}