import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  messages: [
    {
      role: 'assistant',
      content: "👋 Hello! I am your AI CRM Assistant. I can help you log interactions quickly.\n\nTry typing something like:\n*\"Met Dr. Smith today, discussed Product X efficacy, positive sentiment, shared brochure\"*\n\nor ask me to analyze sentiment, suggest follow-ups, or edit fields!",
    }
  ],
  loading: false,
  suggestedFollowUps: [],
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setSuggestedFollowUps: (state, action) => {
      const followUps = action.payload;
      if (Array.isArray(followUps)) {
        state.suggestedFollowUps = followUps;
      } else if (typeof followUps === 'string') {
        // split by bullet marks
        state.suggestedFollowUps = followUps
          .split('\n')
          .map(x => x.replace(/^[*\-\d\.\s]+/, '').trim())
          .filter(x => x.length > 0);
      } else {
        state.suggestedFollowUps = [];
      }
    },
    clearChat: (state) => {
      state.messages = [initialState.messages[0]];
      state.suggestedFollowUps = [];
    }
  },
});

export const {
  addMessage,
  setLoading,
  setSuggestedFollowUps,
  clearChat,
} = chatSlice.actions;

export default chatSlice.reducer;
