import React from 'react';
import Header from './components/Layout/Header';
import LogInteractionForm from './components/Form/LogInteractionForm';
import ChatPanel from './components/Chat/ChatPanel';

function App() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <Header />
      <main className="app-container">
        {/* Left Panel: Form */}
        <section className="form-panel">
          <LogInteractionForm />
        </section>
        

        {/* Right Panel: Chat Assistant */}
        <section className="chat-panel-container">
          <ChatPanel />
        </section>
      </main>
    </div>
  );
}

export default App;
