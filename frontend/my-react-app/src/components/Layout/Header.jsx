import React from 'react';

const Header = () => {
  return (
    <header className="app-header">
      <div className="header-brand">
        <div className="header-logo">
          <span>✦ Erd Studio CRM</span>
          <span className="logo-badge">Life Sciences</span>
        </div>
      </div>
      
      <div className="header-meta">
        <div className="rep-info">
          <strong>Field Rep:</strong> John Weslee (Northeast Territory)
        </div>
        <div className="status-indicator">
          <span className="status-dot"></span>
          <span>Agent Connected</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
