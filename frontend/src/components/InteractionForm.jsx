import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { updateField, submitFinalLog, clearForm } from '../features/interactionSlice';

export default function InteractionForm() {
  const dispatch = useDispatch();
  // We grab the full interaction state slice
  const formState = useSelector((state) => state.interaction);

  const handleChange = (field, value) => {
    dispatch(updateField({ field, value }));
  };

  const handleSave = () => {
    dispatch(submitFinalLog(formState)).then(() => {
      alert('Interaction successfully logged into CRM Database.');
      dispatch(clearForm());
    });
  };

  return (
    <div className="form-container">
      <h2>Log HCP Interaction</h2>
      
      {/* 1. Basic Info Grid */}
      <div className="grid-2">
        <label>
          HCP Name *
          <input 
            type="text" 
            value={formState.hcp_name || ''} 
            onChange={(e) => handleChange('hcp_name', e.target.value)} 
            placeholder="Dr. Jane Smith" 
          />
        </label>
        <label>
          Interaction Type *
          <select 
            value={formState.interaction_type || 'Meeting'} 
            onChange={(e) => handleChange('interaction_type', e.target.value)}
          >
            <option value="Meeting">Meeting</option>
            <option value="Call">Call</option>
            <option value="Email">Email</option>
          </select>
        </label>
      </div>

      {/* 2. Date and Time */}
      <div className="grid-2">
        <label>Date
          <input type="date" value={formState.date || ''} onChange={(e) => handleChange('date', e.target.value)} />
        </label>
        <label>Time
          <input type="time" value={formState.time || ''} onChange={(e) => handleChange('time', e.target.value)} />
        </label>
      </div>

      {/* 3. Outcomes Area */}
      <label>Outcomes / Discussion Summaries
        <textarea 
          rows="4" 
          value={formState.outcomes || ''} 
          onChange={(e) => handleChange('outcomes', e.target.value)} 
          placeholder="Conversational insights go here..." 
        />
      </label>

      {/* 4. Sentiment Radio Group */}
      <div className="sentiment-block">
        <span style={{fontWeight:500}}>Inferred HCP Sentiment</span>
        <div className="radio-group">
          {['Positive', 'Neutral', 'Negative'].map((s) => (
            <label key={s} style={{display:'flex', flexDirection:'row', gap:'0.5rem', alignItems:'center'}}>
              <input 
                type="radio" 
                name="sentiment" 
                checked={formState.sentiment === s} 
                onChange={() => handleChange('sentiment', s)} 
              />
              {s}
            </label>
          ))}
        </div>
      </div>

      {/* ➕ ADDED: The Three Auto-Synced List Fields */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', margin: '15px 0' }}>
        
        {/* Attendees */}
        <div>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151', display: 'block', marginBottom: '4px' }}>👥 Attendees</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '36px', padding: '6px 10px', background: '#ffffff', border: '1px solid #ccc', borderRadius: '4px', alignItems: 'center' }}>
            {(formState.attendees || []).map((person, index) => (
              <span key={index} style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', padding: '2px 8px', borderRadius: '12px', fontSize: '12px' }}>
                {person}
              </span>
            ))}
            {(formState.attendees || []).length === 0 && (
              <span style={{ color: '#9ca3af', fontSize: '12px', fontStyle: 'italic' }}>No attendees extracted</span>
            )}
          </div>
        </div>

        {/* Topics Discussed */}
        <div>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151', display: 'block', marginBottom: '4px' }}>💬 Topics Discussed</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '36px', padding: '6px 10px', background: '#ffffff', border: '1px solid #ccc', borderRadius: '4px', alignItems: 'center' }}>
            {(formState.topics_discussed || []).map((topic, index) => (
              <span key={index} style={{ background: '#f5f3ff', color: '#5b21b6', border: '1px solid #ddd6fe', padding: '2px 8px', borderRadius: '12px', fontSize: '12px' }}>
                {topic}
              </span>
            ))}
            {(formState.topics_discussed || []).length === 0 && (
              <span style={{ color: '#9ca3af', fontSize: '12px', fontStyle: 'italic' }}>No topics extracted</span>
            )}
          </div>
        </div>

        {/* Materials Provided */}
        <div>
          <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151', display: 'block', marginBottom: '4px' }}>📄 Materials Provided</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '36px', padding: '6px 10px', background: '#ffffff', border: '1px solid #ccc', borderRadius: '4px', alignItems: 'center' }}>
            {(formState.materials_provided || []).map((material, index) => (
              <span key={index} style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: '12px', fontSize: '12px' }}>
                {material}
              </span>
            ))}
            {(formState.materials_provided || []).length === 0 && (
              <span style={{ color: '#9ca3af', fontSize: '12px', fontStyle: 'italic' }}>No materials extracted</span>
            )}
          </div>
        </div>

      </div>

      {/* 5. Follow Up */}
      <label style={{marginTop:'1rem'}}>Follow Up Actions
        <input 
          type="text" 
          value={formState.follow_up_action || ''} 
          onChange={(e) => handleChange('follow_up_action', e.target.value)} 
        />
      </label>

      {/* 6. AI Suggestions (Safe Render) */}
      <div className="suggestions" style={{background:'#f1f5f9', padding:'1rem', borderRadius:'8px', margin:'1rem 0'}}>
        <h4 style={{margin:0}}>AI Suggestions Panel</h4>
        <ul>
          {/* We already normalized this to strings in the slice, but added a safety check here */}
          {Array.isArray(formState.ai_suggestions) && formState.ai_suggestions.length > 0 ? (
            formState.ai_suggestions.map((sug, idx) => <li key={idx}>{sug}</li>)
          ) : (
            <li style={{color: '#666'}}>No suggestions yet...</li>
          )}
        </ul>
      </div>

      <button className="btn-log" onClick={handleSave}>Log Interaction</button>
    </div>
  );
}