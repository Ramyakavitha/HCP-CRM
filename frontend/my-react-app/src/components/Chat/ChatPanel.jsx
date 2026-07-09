import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addMessage, setLoading, setSuggestedFollowUps } from '../../store/slices/chatSlice';
import { setForm, setField } from '../../store/slices/interactionSlice';
import ChatMessage from './ChatMessage';
import { sendChatMessage } from '../../services/api';

const ChatPanel = () => {
  const dispatch = useDispatch();
  const { messages, loading } = useSelector((state) => state.chat);
  
  const [input, setInput] = useState('');
  const [formUpdatedToast, setFormUpdatedToast] = useState(false);
  const messagesEndRef = useRef(null);

  const starterPrompt = "Met Dr. Smith today, discussed Product X efficacy, positive sentiment, shared brochure";

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim() || loading) return;

    // 1. Dispatch user message
    dispatch(addMessage({ role: 'user', content: text }));
    if (!textToSend) setInput('');
    dispatch(setLoading(true));

    try {
      // 2. Send request to agent (pass full history including the new user message)
      const response = await sendChatMessage(text, messages);

      // 3. Dispatch assistant reply
      dispatch(addMessage({ role: 'assistant', content: response.response }));

      // 4. If AI extracted form details, auto-populate the form
      if (response.extracted_data) {
        if (response.action === 'edit_interaction') {
          const { field, new_value } = response.extracted_data;
          if (field && new_value !== undefined) {
            // Check if field is materials or samples, sync tag lists
            if (field === 'materials_shared') {
              dispatch(setField({ field, value: new_value }));
              dispatch(setForm({ materials_shared: new_value }));
            } else if (field === 'samples_distributed') {
              dispatch(setField({ field, value: new_value }));
              dispatch(setForm({ samples_distributed: new_value }));
            } else {
              dispatch(setField({ field, value: new_value }));
            }
            setFormUpdatedToast(true);
            setTimeout(() => setFormUpdatedToast(false), 3000);
          }
        } else {
          // Standard auto-populate for logging or other tools
          dispatch(setForm(response.extracted_data));
          setFormUpdatedToast(true);
          setTimeout(() => setFormUpdatedToast(false), 3000);
        }
      }

      // 5. If action is suggestions, update follow ups
      if (response.action === 'get_follow_up_suggestions' && response.extracted_data) {
        const suggestions = response.extracted_data.suggestions || response.extracted_data.follow_up_actions || [];
        dispatch(setSuggestedFollowUps(suggestions));
      } else if (response.extracted_data && response.extracted_data.follow_up_actions) {
        // Also check if follow_ups exist on standard logging
        dispatch(setSuggestedFollowUps(response.extracted_data.follow_up_actions));
      }

    } catch (err) {
      console.error(err);
      dispatch(
        addMessage({
          role: 'assistant',
          content: '⚠️ **System Error**: Failed to communicate with the CRM agent. Check if backend is running.',
        })
      );
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <span style={{ fontSize: '18px' }}>🤖</span>
        <h3>AI Assistant – Log interaction via chat</h3>
      </div>

      {/* Messages list */}
      <div className="chat-messages">
        {messages.map((msg, index) => (
          <ChatMessage key={index} message={msg} />
        ))}
        {loading && (
          <div className="message-bubble assistant">
            <div className="typing-indicator">
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompt starter */}
      {messages.length === 1 && (
        <div className="chat-suggestions">
          <span className="suggestion-prompt">💡 Suggested Starter:</span>
          <button
            type="button"
            className="suggestion-pill"
            onClick={() => handleSend(starterPrompt)}
            disabled={loading}
          >
            "{starterPrompt}"
          </button>
        </div>
      )}

      {/* Input bar */}
      <div className="chat-input-container">
        <input
          type="text"
          className="chat-input"
          placeholder="Describe the interaction in plain English..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
          disabled={loading}
        />
        <button
          type="button"
          onClick={() => handleSend()}
          className="chat-send-btn"
          disabled={!input.trim() || loading}
        >
          <span>➔</span>
        </button>
      </div>

      {/* Form updated notification */}
      {formUpdatedToast && (
        <div className="toast-notification success" style={{ bottom: '80px', left: 'auto', right: '24px' }}>
          Form updated ✓
        </div>
      )}
    </div>
  );
};

export default ChatPanel;
