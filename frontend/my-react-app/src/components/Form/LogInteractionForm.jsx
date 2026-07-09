import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  setField,
  setForm,
  addMaterialPill,
  removeMaterialPill,
  addSamplePill,
  removeSamplePill,
  resetForm,
  setLoading,
  setError,
} from '../../store/slices/interactionSlice';
import { setSuggestedFollowUps } from '../../store/slices/chatSlice';
import FormField from './FormField';
import { getHCPs, createInteraction } from '../../services/api';

const LogInteractionForm = () => {
  const dispatch = useDispatch();
  const { form, loading, error } = useSelector((state) => state.interaction);
  const { suggestedFollowUps } = useSelector((state) => state.chat);

  // Local UI States
  const [hcpSearch, setHcpSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [materialInput, setMaterialInput] = useState('');
  const [sampleInput, setSampleInput] = useState('');
  const [toast, setToast] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  // Synced state helper
  useEffect(() => {
    if (form.hcp_name !== hcpSearch && hcpSearch === '') {
      setHcpSearch(form.hcp_name);
    }
  }, [form.hcp_name]);

  // HCP search query handler (debounced)
  useEffect(() => {
    if (!hcpSearch || hcpSearch.trim() === '' || hcpSearch === form.hcp_name) {
      setSearchResults([]);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const results = await getHCPs(hcpSearch);
        setSearchResults(results);
        setShowDropdown(true);
      } catch (err) {
        console.error('Failed to search HCPs:', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [hcpSearch, form.hcp_name]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleHcpSelect = (hcp) => {
    dispatch(setField({ field: 'hcp_name', value: hcp.name }));
    setHcpSearch(hcp.name);
    setShowDropdown(false);
    setSearchResults([]);
  };

  const handleAddMaterial = (e) => {
    e.preventDefault();
    if (materialInput.trim()) {
      dispatch(addMaterialPill(materialInput));
      setMaterialInput('');
    }
  };

  const handleAddSample = (e) => {
    e.preventDefault();
    if (sampleInput.trim()) {
      dispatch(addSamplePill(sampleInput));
      setSampleInput('');
    }
  };

  const handleSummarizeVoiceNote = () => {
    // Mock the user voice note transcription
    setIsRecording(true);
    showToast('🔴 Recording voice note... Speak now.', 'success');
    
    setTimeout(() => {
      setIsRecording(false);
      const mockTranscription = {
        hcp_name: 'Dr. Jane Smith',
        interaction_type: 'Meeting',
        attendees: 'Dr. Jane Smith, John Weslee',
        topics_discussed: 'Reviewed clinical data for Cardiovascular drug Product X. Addressed key concerns regarding side effects and patient tolerability.',
        sentiment: 'Neutral',
        outcomes: 'Dr. Smith expressed cautious interest but needs to review safety documentation before modifying prescriptions.',
        follow_up_actions: 'Send cardiovascular clinical trial PDF. Coordinate follow-up lunch meeting next month.',
        materials_shared: 'Clinical Trial PDF, Product Brochure',
        samples_distributed: 'Product X 10mg Starter Kit'
      };
      
      dispatch(setForm(mockTranscription));
      setHcpSearch(mockTranscription.hcp_name);
      
      // Seed suggestions
      dispatch(setSuggestedFollowUps([
        "Send cardiovascular clinical trial safety PDF",
        "Schedule follow-up lunch meeting for August",
        "Introduce Dr. Smith to Medical Science Liaison (MSL)"
      ]));

      showToast('✦ Voice Note transcribed and loaded into form!', 'success');
    }, 3000);
  };

  const handleSuggestionClick = (suggestion) => {
    const current = form.follow_up_actions ? form.follow_up_actions.trim() : '';
    const updated = current ? `${current}\n• ${suggestion}` : `• ${suggestion}`;
    dispatch(setField({ field: 'follow_up_actions', value: updated }));
    showToast('Suggested follow-up added to form!', 'success');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.hcp_name) {
      dispatch(setError('HCP Name is a required field.'));
      showToast('Please select or enter an HCP name.', 'error');
      return;
    }

    dispatch(setLoading(true));
    dispatch(setError(null));

    // Map list pills back to string formats for API
    const submissionPayload = {
      ...form,
      materials_shared: form.materials_list.join(', '),
      samples_distributed: form.samples_list.join(', '),
    };

    // Remove client-only properties
    delete submissionPayload.materials_list;
    delete submissionPayload.samples_list;

    try {
      const response = await createInteraction(submissionPayload);
      
      showToast(`🎉 Interaction logged successfully! (ID: ${response.id})`, 'success');
      
      // If AI suggestions were generated, let's keep them, otherwise get mock ones
      if (suggestedFollowUps.length === 0) {
        dispatch(setSuggestedFollowUps([
          `Follow up with ${form.hcp_name} on discussed topics`,
          "Provide requested medical literature files",
          "Log next visit schedule in calendar"
        ]));
      }

      // Reset form fields
      dispatch(resetForm());
      setHcpSearch('');
    } catch (err) {
      console.error(err);
      dispatch(setError(err.response?.data?.detail || 'Failed to submit interaction to database.'));
      showToast('Submission failed.', 'error');
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <div className="log-interaction-form-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>Log HCP Interaction</h2>
        <button
          type="button"
          onClick={handleSummarizeVoiceNote}
          className="btn btn-accent"
          disabled={isRecording || loading}
        >
          {isRecording ? 'Listening...' : '✦ Summarize Voice Note'}
        </button>
      </div>

      {error && (
        <div className="error-panel">
          <strong>Error:</strong> {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Section 1: Interaction Details */}
        <div className="form-section">
          <h3 className="section-title">Interaction Details</h3>
          
          <div className="form-group">
            <FormField label="HCP Name" id="hcp_name" required>
              <div className="searchable-select-container">
                <input
                  type="text"
                  id="hcp_name"
                  className="input-field"
                  placeholder="Type to search HCPs (e.g. Smith)..."
                  value={hcpSearch}
                  onChange={(e) => setHcpSearch(e.target.value)}
                  onFocus={() => { if (searchResults.length > 0) setShowDropdown(true); }}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                  autoComplete="off"
                  required
                />
                {showDropdown && searchResults.length > 0 && (
                  <div className="dropdown-menu">
                    {searchResults.map((hcp) => (
                      <div
                        key={hcp.id}
                        className="dropdown-item"
                        onMouseDown={() => handleHcpSelect(hcp)}
                      >
                        <span className="item-title">{hcp.name}</span>
                        <span className="item-sub">{hcp.specialty} • {hcp.institution}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </FormField>
          </div>

          <div className="form-grid">
            <FormField label="Interaction Type" id="interaction_type" required>
              <select
                id="interaction_type"
                className="input-field"
                value={form.interaction_type}
                onChange={(e) => dispatch(setField({ field: 'interaction_type', value: e.target.value }))}
              >
                <option value="Meeting">Meeting</option>
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Conference">Conference</option>
                <option value="Other">Other</option>
              </select>
            </FormField>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <FormField label="Date" id="date" required>
                <input
                  type="date"
                  id="date"
                  className="input-field"
                  value={form.date}
                  onChange={(e) => dispatch(setField({ field: 'date', value: e.target.value }))}
                  required
                />
              </FormField>

              <FormField label="Time" id="time" required>
                <input
                  type="time"
                  id="time"
                  className="input-field"
                  value={form.time}
                  onChange={(e) => dispatch(setField({ field: 'time', value: e.target.value }))}
                  required
                />
              </FormField>
            </div>
          </div>

          <FormField label="Attendees" id="attendees">
            <input
              type="text"
              id="attendees"
              className="input-field"
              placeholder="e.g. John Doe, Dr. Smith, Jane Miller"
              value={form.attendees}
              onChange={(e) => dispatch(setField({ field: 'attendees', value: e.target.value }))}
            />
          </FormField>

          <FormField label="Topics Discussed" id="topics_discussed">
            <textarea
              id="topics_discussed"
              className="input-field"
              placeholder="Detail products, efficacy data, clinical questions..."
              value={form.topics_discussed}
              onChange={(e) => dispatch(setField({ field: 'topics_discussed', value: e.target.value }))}
            />
          </FormField>
        </div>

        {/* Section 2: Materials & Samples */}
        <div className="form-section">
          <h3 className="section-title">Materials Shared & Samples Distributed</h3>
          
          <div className="form-group">
            <label htmlFor="materials_shared">Materials Shared</label>
            <div className="list-builder-row">
              <input
                type="text"
                id="materials_shared"
                className="input-field"
                placeholder="e.g. Product X Safety Brochure"
                value={materialInput}
                onChange={(e) => setMaterialInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddMaterial(e); } }}
              />
              <button type="button" onClick={handleAddMaterial} className="btn btn-secondary">
                Add
              </button>
            </div>
            <div className="pill-container">
              {form.materials_list.map((item, index) => (
                <span key={index} className="pill" title="Click to remove">
                  {item}
                  <button type="button" className="pill-remove-btn" onClick={() => dispatch(removeMaterialPill(item))}>
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="samples_distributed">Samples Distributed</label>
            <div className="list-builder-row">
              <input
                type="text"
                id="samples_distributed"
                className="input-field"
                placeholder="e.g. 5x Product X 20mg Starter Pack"
                value={sampleInput}
                onChange={(e) => setSampleInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSample(e); } }}
              />
              <button type="button" onClick={handleAddSample} className="btn btn-secondary">
                Add Sample
              </button>
            </div>
            <div className="pill-container">
              {form.samples_list.map((item, index) => (
                <span key={index} className="pill" title="Click to remove">
                  {item}
                  <button type="button" className="pill-remove-btn" onClick={() => dispatch(removeSamplePill(item))}>
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Section 3: Sentiment & Outcomes */}
        <div className="form-section">
          <h3 className="section-title">Sentiment & Outcomes</h3>

          <div className="form-group">
            <label>Observed/Inferred HCP Sentiment</label>
            <div className="sentiment-radios">
              {['Positive', 'Neutral', 'Negative'].map((sent) => (
                <label
                  key={sent}
                  className={`sentiment-label ${sent.toLowerCase()} ${form.sentiment === sent ? 'active' : ''}`}
                >
                  <input
                    type="radio"
                    name="sentiment"
                    value={sent}
                    checked={form.sentiment === sent}
                    onChange={() => dispatch(setField({ field: 'sentiment', value: sent }))}
                  />
                  <span className="sentiment-dot"></span>
                  {sent}
                </label>
              ))}
            </div>
          </div>

          <FormField label="Outcomes" id="outcomes">
            <textarea
              id="outcomes"
              className="input-field"
              placeholder="Next steps, agreements, clinic interest level..."
              value={form.outcomes}
              onChange={(e) => dispatch(setField({ field: 'outcomes', value: e.target.value }))}
            />
          </FormField>

          <FormField label="Follow-up Actions" id="follow_up_actions">
            <textarea
              id="follow_up_actions"
              className="input-field"
              placeholder="Rep specific follow-ups (e.g. Schedule meeting)..."
              value={form.follow_up_actions}
              onChange={(e) => dispatch(setField({ field: 'follow_up_actions', value: e.target.value }))}
            />
          </FormField>
        </div>

        {/* AI suggested follow ups */}
        {suggestedFollowUps.length > 0 && (
          <div className="form-section">
            <h3 className="section-title">AI Suggested Follow-ups</h3>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px' }}>
              💡 Click suggestions to automatically append them to follow-up actions:
            </p>
            <div className="suggestions-list">
              {suggestedFollowUps.map((item, index) => (
                <div
                  key={index}
                  className="suggestion-item"
                  onClick={() => handleSuggestionClick(item)}
                >
                  <span>✦</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {form.ai_summary && (
          <div className="ai-summary-box">
            <strong>AI Auto-Generated Summary:</strong>
            <p>{form.ai_summary}</p>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-submit"
          disabled={loading}
        >
          {loading ? 'Logging Interaction...' : 'Log Interaction'}
        </button>
      </form>

      {/* Toast Render */}
      {toast && (
        <div className={`toast-notification ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
};

export default LogInteractionForm;
