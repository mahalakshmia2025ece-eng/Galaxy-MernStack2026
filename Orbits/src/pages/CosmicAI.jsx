
import React, { useState } from 'react';
import './CosmicAI.css';

const API_URL = 'https://galaxy-mernstack2026.onrender.com/api/rag';

const CosmicAI = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello, Explorer! 🚀 Upload a PDF and ask me questions about its contents!'
    }
  ]);

  const [input, setInput] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState('');
  const [sending, setSending] = useState(false);

  const handleUpload = async () => {
    if (!file) {
      alert('Please select a PDF file.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploading(true);

      const response = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'PDF upload failed');
      }

      setUploadedFile(data.filename);

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: `PDF uploaded successfully! 📄 ${data.filename} (${data.totalChunks} chunks). You can now ask questions about this document.`
        }
      ]);

      setFile(null);
    } catch (error) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || sending) return;

    const question = input.trim();

    setMessages(prev => [
      ...prev,
      { role: 'user', content: question }
    ]);

    setInput('');

    try {
      setSending(true);

      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ question })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Chat failed');
      }

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer,
          sources: data.sources || []
        }
      ]);
    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: `Sorry, something went wrong: ${error.message}`
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cosmic-ai-page">

      <div className="cosmic-ai-header">
        <h1>Cosmic AI</h1>
        <p>Your Intelligent Space Companion</p>
      </div>

      <div className="cosmic-chat-container">

        <div className="cosmic-pdf-upload">
          <h3>📄 Upload Your PDF</h3>

          <div className="cosmic-upload-controls">
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files[0] || null)}
            />

            <button onClick={handleUpload} disabled={uploading || !file}>
              {uploading ? 'Uploading...' : 'Upload PDF'}
            </button>
          </div>

          {uploadedFile && (
            <p className="cosmic-upload-status">
              <span>✓ Uploaded:</span> {uploadedFile}
            </p>
          )}
        </div>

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
                <p>{message.content}</p>

                {message.sources?.length > 0 && (
                  <div className="cosmic-sources">
                    <strong>Sources:</strong>
                    {message.sources.map((source, sourceIndex) => (
                      <p key={sourceIndex}>
                        📄 {source.filename} — Score: {source.score.toFixed(3)}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="cosmic-loading">
              Cosmic AI is thinking...
            </div>
          )}

        </div>

        <div className="cosmic-chat-input">

          <input
            type="text"
            placeholder="Ask a question about your PDF..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={sending}
          />

          <button onClick={handleSend} disabled={sending || !input.trim()}>
            Send 🚀
          </button>

        </div>

      </div>

    </div>
  );
};

export default CosmicAI;
