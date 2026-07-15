import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// 1. Asynchronous thunk to call your FastAPI backend
export const processChatMessage = createAsyncThunk(
  'interaction/processChatMessage',
  async ({ message, current_state }, { rejectWithValue }) => {
    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: message, 
          current_state: current_state
        }),
      });

      if (!response.ok) {
        throw new Error('Server responded with an error status');
      }

      const data = await response.json();
      return data; 
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// 2. Asynchronous thunk to commit final form state to DB
export const submitFinalLog = createAsyncThunk(
  'interaction/submitFinalLog',
  async (formState, { rejectWithValue }) => {
    try {
      const response = await fetch('http://localhost:8000/api/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formState),
      });
      return await response.json();
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const getTodayDateString = () => new Date().toISOString().split('T')[0];

const initialState = {
  hcp_name: '',
  interaction_type: 'Meeting',
  date: getTodayDateString(),
  time: '12:00',
  attendees: [],
  topics_discussed: [],
  materials_provided: [],
  sentiment: 'Neutral',
  outcomes: '',
  follow_up_action: '',
  ai_suggestions: [],
  status: 'idle',
  error: null,
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    updateField: (state, action) => {
      const { field, value } = action.payload;
      state[field] = value;
    },
    clearForm: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(processChatMessage.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(processChatMessage.fulfilled, (state, action) => {
        state.status = 'succeeded';
        
        // 🧼 Safe mapping of basic text parameters
        state.hcp_name = action.payload.hcp_name || '';
        state.interaction_type = action.payload.interaction_type || 'Meeting';
        state.outcomes = action.payload.outcomes || action.payload.discussion_outcomes || '';
        state.follow_up_action = action.payload.follow_up_action || action.payload.follow_up_actions || '';
        
        // 📅 Robust Date Normalization
        const rawDate = action.payload.date || action.payload.interaction_date;
        if (rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
          state.date = rawDate;
        } else {
          state.date = state.date || getTodayDateString();
        }

        // ⏰ Robust Time Normalization
        const rawTime = action.payload.time || action.payload.interaction_time;
        if (rawTime && /^\d{2}:\d{2}/.test(rawTime)) {
          state.time = rawTime.substring(0, 5);
        } else {
          state.time = state.time || '12:00';
        }

        // 🧠 Robust Sentiment Normalization
        let rawSentiment = action.payload.sentiment || action.payload.inferred_sentiment;
        if (rawSentiment && typeof rawSentiment === 'object') {
          rawSentiment = rawSentiment.label || rawSentiment.value || 'Neutral';
        }
        
        if (typeof rawSentiment === 'string') {
          const cleanSent = rawSentiment.trim().toLowerCase();
          if (cleanSent.includes('pos')) state.sentiment = 'Positive';
          else if (cleanSent.includes('neg')) state.sentiment = 'Negative';
          else state.sentiment = 'Neutral';
        } else {
          state.sentiment = 'Neutral';
        }

        // 👥 NEW: Safe extraction mapping for Attendees
        if (Array.isArray(action.payload.attendees)) {
          state.attendees = action.payload.attendees.map(person => 
            typeof person === 'object' && person !== null ? String(Object.values(person)[0]) : String(person)
          );
        } else {
          state.attendees = [];
        }

        // 💬 NEW: Safe extraction mapping for Topics Discussed
        if (Array.isArray(action.payload.topics_discussed)) {
          state.topics_discussed = action.payload.topics_discussed.map(topic => 
            typeof topic === 'object' && topic !== null ? String(Object.values(topic)[0]) : String(topic)
          );
        } else {
          state.topics_discussed = [];
        }

        // 📄 NEW: Safe extraction mapping for Materials Provided
        if (Array.isArray(action.payload.materials_provided)) {
          state.materials_provided = action.payload.materials_provided.map(mat => 
            typeof mat === 'object' && mat !== null ? String(Object.values(mat)[0]) : String(mat)
          );
        } else {
          state.materials_provided = [];
        }
        
        // 💡 Safe mapping for AI suggestions
        if (Array.isArray(action.payload.ai_suggestions)) {
          state.ai_suggestions = action.payload.ai_suggestions.map(sug => {
            return typeof sug === 'object' && sug !== null 
              ? (sug.insight || sug.text || Object.values(sug)[0] || JSON.stringify(sug)) 
              : String(sug);
          });
        } else {
          state.ai_suggestions = [];
        }
      })
      .addCase(processChatMessage.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      });
  },
});

export const { updateField, clearForm } = interactionSlice.actions;
export default interactionSlice.reducer;