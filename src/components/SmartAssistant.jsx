import { useState, useEffect, useRef } from 'react';
import { HiOutlineSparkles, HiOutlineLightningBolt, HiOutlineShieldCheck, HiOutlineChatAlt2, HiOutlineAnnotation } from 'react-icons/hi';
import './SmartAssistant.css';

export default function SmartAssistant({ records }) {
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      type: 'bot', 
      text: "Hello! I'm your BlockHealth AI Assistant. I operate 100% locally in your browser using a neural transformer model - no health data ever leaves your device. How can I help you today?",
      options: ['Analyze my latest records', 'Are my files secure?', 'General health tips']
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const workerRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    // Initialize AI Worker
    workerRef.current = new Worker(new URL('../utils/ai.worker.js', import.meta.url), {
      type: 'module'
    });

    workerRef.current.onmessage = (e) => {
      const { status, output, progress, error } = e.data;
      
      if (status === 'progress') {
        setLoadProgress(Math.round(progress.progress || 0));
      } else if (status === 'ready') {
        setIsModelLoading(false);
      } else if (status === 'complete') {
        setIsTyping(false);
        setMessages(prev => [...prev, { id: Date.now(), type: 'bot', text: output }]);
      } else if (status === 'error') {
        setIsTyping(false);
        setMessages(prev => [...prev, { id: Date.now(), type: 'bot', text: "Error: Local AI failed to process. Falling back to secure mode." }]);
      }
    };

    workerRef.current.postMessage({ type: 'load' });

    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (text) => {
    const userMsg = text || input;
    if (!userMsg.trim() || isTyping || isModelLoading) return;

    setMessages(prev => [...prev, { id: Date.now(), type: 'user', text: userMsg }]);
    setInput('');
    setIsTyping(true);

    // Send to worker for generation
    workerRef.current.postMessage({ type: 'generate', text: userMsg });
  };

  return (
    <div className="assistant-container card animate-fadeInUp">
      <div className="assistant-header">
        <div className="flex-gap">
          <div className="assistant-avatar">
            <HiOutlineSparkles />
          </div>
          <div>
            <div className="assistant-name">Smart Assistant</div>
            <div className="assistant-status">
              <HiOutlineShieldCheck className="mr-xs" /> Privacy Protected (Local)
            </div>
          </div>
        </div>
        <div className="assistant-badge">AI BETA</div>
      </div>

      <div className="chat-window" style={{ position: 'relative' }}>
        {isModelLoading && (
          <div className="model-loader-overlay">
            <div className="spinner-sm" />
            <p>Initializing Local AI Engine... {loadProgress}%</p>
            <small>This only happens once (cached locally thereafter)</small>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`chat-message ${msg.type}`}>
            <div className="message-bubble">{msg.text}</div>
            
            {msg.options && (
              <div className="message-options">
                {msg.options.map(opt => (
                  <button key={opt} className="option-btn" onClick={() => handleSend(opt)}>
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {isTyping && (
          <div className="chat-message bot typing">
            <div className="typing-indicator"><span></span><span></span><span></span></div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="chat-input-area">
        <input 
          type="text" 
          placeholder="Ask about your health data..." 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
        />
        <button className="send-btn" onClick={() => handleSend()} disabled={!input.trim()}>
          <HiOutlineLightningBolt />
        </button>
      </div>

      <div className="assistant-footer">
        <HiOutlineAnnotation /> Tips: Try "Analyze my vitals" or "Are my records verified?"
      </div>
    </div>
  );
}
