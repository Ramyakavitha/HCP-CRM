import React from 'react';

const FormField = ({ label, id, error, required, children }) => {
  return (
    <div className="form-group">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <label htmlFor={id}>
          {label} {required && <span style={{ color: 'var(--error)' }}>*</span>}
        </label>
        {error && <span style={{ color: 'var(--error)', fontSize: '11px', fontWeight: '500' }}>{error}</span>}
      </div>
      <div style={{ marginTop: '4px' }}>
        {children}
      </div>
    </div>
  );
};

export default FormField;
