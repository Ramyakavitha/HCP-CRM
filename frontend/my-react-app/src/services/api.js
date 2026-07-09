import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getHCPs = async (search = '') => {
  const response = await api.get(`/api/hcps?search=${encodeURIComponent(search)}`);
  return response.data;
};

export const getInteractions = async () => {
  const response = await api.get('/api/interactions');
  return response.data;
};

export const createInteraction = async (data) => {
  // Convert date format from YYYY-MM-DD to DD-MM-YYYY before saving to database
  const payload = { ...data };
  if (payload.date && payload.date.includes('-')) {
    const parts = payload.date.split('-');
    if (parts[0].length === 4 && parts[2].length === 2) {
      // YYYY-MM-DD -> DD-MM-YYYY
      payload.date = `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
  }
  
  const response = await api.post('/api/interactions', payload);
  return response.data;
};

export const updateInteraction = async (id, data) => {
  const payload = { ...data };
  if (payload.date && payload.date.includes('-')) {
    const parts = payload.date.split('-');
    if (parts[0].length === 4 && parts[2].length === 2) {
      // YYYY-MM-DD -> DD-MM-YYYY
      payload.date = `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
  }

  const response = await api.patch(`/api/interactions/${id}`, payload);
  return response.data;
};

export const deleteInteraction = async (id) => {
  const response = await api.delete(`/api/interactions/${id}`);
  return response.data;
};

export const sendChatMessage = async (message, history) => {
  // Filter history to exclude initial greeting or system instructions if needed,
  // but sending standard role/content messages is expected.
  const formattedHistory = history.map(msg => ({
    role: msg.role,
    content: msg.content,
  }));

  const response = await api.post('/api/chat', {
    message,
    conversation_history: formattedHistory,
  });
  return response.data;
};

export default {
  getHCPs,
  getInteractions,
  createInteraction,
  updateInteraction,
  deleteInteraction,
  sendChatMessage,
};
