import React from 'react';

const ChatMessage = ({ message }) => {
  const { role, content } = message;
  const isUser = role === 'user';

  // Simple markdown-lite formatter
  const formatContent = (text) => {
    if (!text) return null;
    
    // Split by newlines
    const lines = text.split('\n');
    let listOpen = false;
    const formattedElements = [];
    let listItems = [];

    const parseBoldText = (input) => {
      // Find matches for **bold**
      const parts = input.split(/\*\*([^*]+)\*\*/g);
      return parts.map((part, index) => {
        // odd indices represent match groups inside **
        if (index % 2 === 1) {
          return <strong key={index}>{part}</strong>;
        }
        return part;
      });
    };

    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      const isListItem = trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ') || trimmedLine.startsWith('• ');

      if (isListItem) {
        if (!listOpen) {
          listOpen = true;
          listItems = [];
        }
        const bulletText = trimmedLine.replace(/^[*\-•]\s+/, '');
        listItems.push(<li key={index}>{parseBoldText(bulletText)}</li>);
      } else {
        if (listOpen) {
          listOpen = false;
          formattedElements.push(
            <ul key={`list-${index}`} style={{ margin: '8px 0 8px 20px' }}>
              {listItems}
            </ul>
          );
        }
        if (trimmedLine !== '') {
          formattedElements.push(<p key={index} style={{ marginBottom: '8px' }}>{parseBoldText(line)}</p>);
        } else {
          formattedElements.push(<div key={index} style={{ height: '8px' }} />);
        }
      }
    });

    // If list is still open at the end of the text
    if (listOpen) {
      formattedElements.push(
        <ul key="list-end" style={{ margin: '8px 0 8px 20px' }}>
          {listItems}
        </ul>
      );
    }

    return formattedElements;
  };

  return (
    <div className={`message-bubble ${isUser ? 'user' : 'assistant'}`}>
      {formatContent(content)}
    </div>
  );
};

export default ChatMessage;
