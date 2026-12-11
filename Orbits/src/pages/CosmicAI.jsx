
import React, { useState } from 'react';
import './CosmicAI.css';

const CosmicAI = () => {

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello, Explorer! 🚀 I am Cosmic AI. Ask me anything about the universe, planets, galaxies or science!'
    }
  ]);

  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage = {
      role: 'user',
      content: input
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
  };

  return (
    <div className="cosmic-ai-page">

      <div className="cosmic-ai-header">
        <h1>Cosmic AI</h1>
        <p>Your Intelligent Space Companion</p>
      </div>

      <div className="cosmic-chat-container">

        <div className="cosmic-chat-messages">

          {messages.map((message, index) => (
            <div
              key={index}
              className={`cosmic-message ${message.role}`}
            >
              <div className="cosmic-avatar">
                {message.role === 'assistant' ? '🌌' : '👨‍🚀'}
              </div>

              <div className="cosmic-message-content">
                {message.content}
              </div>
            </div>
          ))}

        </div>

        <div className="cosmic-chat-input">

          <input
            type="text"
            placeholder="Ask anything about the universe..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />

          <button onClick={handleSend}>
            Send 🚀
          </button>

        </div>

      </div>

    </div>
  );
};

export default CosmicAI;
