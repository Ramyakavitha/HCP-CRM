import { createSlice } from '@reduxjs/toolkit';

const getTodayDateString = () => {
  // Returns date in YYYY-MM-DD for native input
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const getCurrentTimeString = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const initialFormState = {
  hcp_name: '',
  interaction_type: 'Meeting',
  date: getTodayDateString(),
  time: getCurrentTimeString(),
  attendees: '',
  topics_discussed: '',
  materials_shared: '', // text inputs separated or handled as pill lists
  materials_list: [],   // structured pills
  samples_distributed: '',
  samples_list: [],     // structured pills
  sentiment: 'Neutral',
  outcomes: '',
  follow_up_actions: '',
  ai_summary: '',
};

const initialState = {
  form: initialFormState,
  interactions: [],
  loading: false,
  error: null,
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    setField: (state, action) => {
      const { field, value } = action.payload;
      state.form[field] = value;
    },
    setForm: (state, action) => {
      // Merge new values into the current form
      const data = action.payload;
      
      // If date is passed in DD-MM-YYYY format from backend/agent, convert to YYYY-MM-DD for native date input
      let formattedDate = data.date || state.form.date;
      if (formattedDate && formattedDate.includes('-')) {
        const parts = formattedDate.split('-');
        if (parts[0].length === 2 && parts[2].length === 4) {
          // DD-MM-YYYY -> YYYY-MM-DD
          formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
      }

      state.form = {
        ...state.form,
        hcp_name: data.hcp_name !== undefined ? data.hcp_name : state.form.hcp_name,
        interaction_type: data.interaction_type !== undefined ? data.interaction_type : state.form.interaction_type,
        date: formattedDate,
        time: data.time !== undefined ? data.time : state.form.time,
        attendees: data.attendees !== undefined ? data.attendees : state.form.attendees,
        topics_discussed: data.topics_discussed !== undefined ? data.topics_discussed : state.form.topics_discussed,
        sentiment: data.sentiment !== undefined ? data.sentiment : state.form.sentiment,
        outcomes: data.outcomes !== undefined ? data.outcomes : state.form.outcomes,
        follow_up_actions: data.follow_up_actions !== undefined ? data.follow_up_actions : state.form.follow_up_actions,
        ai_summary: data.ai_summary !== undefined ? data.ai_summary : state.form.ai_summary,
      };

      // Process materials_shared and samples_distributed strings into list array if provided
      if (data.materials_shared !== undefined) {
        if (Array.isArray(data.materials_shared)) {
          state.form.materials_list = data.materials_shared;
        } else if (typeof data.materials_shared === 'string') {
          state.form.materials_list = data.materials_shared
            .split(',')
            .map(x => x.trim())
            .filter(x => x.length > 0);
        }
      }
      if (data.samples_distributed !== undefined) {
        if (Array.isArray(data.samples_distributed)) {
          state.form.samples_list = data.samples_distributed;
        } else if (typeof data.samples_distributed === 'string') {
          state.form.samples_list = data.samples_distributed
            .split(',')
            .map(x => x.trim())
            .filter(x => x.length > 0);
        }
      }
    },
    addMaterialPill: (state, action) => {
      const pill = action.payload.trim();
      if (pill && !state.form.materials_list.includes(pill)) {
        state.form.materials_list.push(pill);
      }
    },
    removeMaterialPill: (state, action) => {
      state.form.materials_list = state.form.materials_list.filter(
        item => item !== action.payload
      );
    },
    addSamplePill: (state, action) => {
      const pill = action.payload.trim();
      if (pill && !state.form.samples_list.includes(pill)) {
        state.form.samples_list.push(pill);
      }
    },
    removeSamplePill: (state, action) => {
      state.form.samples_list = state.form.samples_list.filter(
        item => item !== action.payload
      );
    },
    resetForm: (state) => {
      state.form = {
        ...initialFormState,
        date: getTodayDateString(),
        time: getCurrentTimeString(),
      };
    },
    setInteractions: (state, action) => {
      state.interactions = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const {
  setField,
  setForm,
  addMaterialPill,
  removeMaterialPill,
  addSamplePill,
  removeSamplePill,
  resetForm,
  setInteractions,
  setLoading,
  setError,
} = interactionSlice.actions;

export default interactionSlice.reducer;
