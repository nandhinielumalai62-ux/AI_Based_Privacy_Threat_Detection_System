import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Send, Cpu, ShieldAlert, Sparkles, HelpCircle } from 'lucide-react';

export default function Chat() {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: "Hello! I am **PrivacyGuard AI**, your virtual cybersecurity assistant. I can query scan logs, explain risk scores, trace Isolation Forest behavioral anomalies, or recommend masking policies. How can I assist you today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const messageText = textToSend || input;
    if (!messageText.trim()) return;

    if (!textToSend) setInput('');

    // Append user message
    const userMsgId = `user_${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      sender: 'user',
      text: messageText,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/chatbot/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ message: messageText })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Chat failed');
      }

      // Append AI reply
      setMessages(prev => [...prev, {
        id: `ai_${Date.now()}`,
        sender: 'ai',
        text: data.reply,
        timestamp: new Date()
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: `ai_err_${Date.now()}`,
        sender: 'ai',
        text: `Error connecting to AI firewall: ${err.message}`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    "What data is risky in my latest file?",
    "How does the AI predict breach risks?",
    "What parameters trigger an anomaly threat?",
    "How can I anonymize sensitive data?"
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] cyber-panel relative overflow-hidden">
      
      {/* Top Banner */}
      <div className="p-4 bg-black/40 border-b border-cyber-border/20 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Cpu className="w-5 h-5 text-cyber-cyan animate-pulse" />
            <span className="absolute bottom-0 right-0 w-1.5 h-1.5 rounded-full bg-cyber-green animate-ping"></span>
          </div>
          <div>
            <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider">PrivacyGuard AI Copilot</h2>
            <span className="text-[9px] text-gray-500 font-mono uppercase">MODEL: CYBER-TFIDF-QA-ENGINE</span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-cyber-cyan/10 border border-cyber-cyan/30 text-cyber-cyan rounded px-2.5 py-0.5 text-[9px] font-cyber">
          <Sparkles className="w-3 h-3 text-cyber-cyan animate-spin-slow" />
          CONTEXT SYNCHRONIZED
        </div>
      </div>

      {/* Message logs area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-black/10">
        {messages.map(msg => {
          const isAi = msg.sender === 'ai';
          return (
            <div 
              key={msg.id} 
              className={`flex items-start gap-3 max-w-[85%] ${isAi ? '' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Avatar */}
              <div className={`p-2 rounded-full border shrink-0 ${isAi ? 'bg-cyber-cyan/10 border-cyber-cyan/30 text-cyber-cyan' : 'bg-black/60 border-cyber-border/30 text-cyber-text'}`}>
                <Terminal className="w-4 h-4" />
              </div>

              {/* Message bubble */}
              <div className="space-y-1">
                <div className={`p-3 rounded text-xs leading-relaxed ${isAi ? 'bg-cyber-cyan/5 border border-cyber-border/10 text-gray-200' : 'bg-gradient-to-r from-cyber-cyan/20 to-blue-500/20 border border-cyber-cyan/30 text-white'}`}>
                  {/* Parse markdown bold format ** */}
                  {msg.text.split('**').map((chunk, i) => i % 2 === 1 ? <strong key={i} className="text-cyber-cyan font-bold">{chunk}</strong> : chunk)}
                </div>
                <span className={`text-[9px] text-gray-600 block ${isAi ? '' : 'text-right'} font-mono`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </span>
              </div>
            </div>
          );
        })}
        {loading && (
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full border bg-cyber-cyan/10 border-cyber-cyan/30 text-cyber-cyan shrink-0 animate-bounce">
              <Cpu className="w-4 h-4 animate-spin" />
            </div>
            <div className="px-4 py-2 bg-cyber-cyan/5 border border-cyber-border/10 rounded text-[10px] text-cyber-cyan font-cyber tracking-widest animate-pulse">
              THINKING...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom suggestions & message input field */}
      <div className="p-4 bg-black/40 border-t border-cyber-border/20 shrink-0 space-y-3">
        {/* Suggestion Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 max-w-full">
          {suggestions.map((s, index) => (
            <button
              key={index}
              onClick={() => handleSendMessage(s)}
              className="px-3 py-1 bg-black/60 border border-cyber-border/20 hover:border-cyber-cyan hover:bg-cyber-cyan/15 rounded text-[10px] text-gray-400 hover:text-cyber-cyan whitespace-nowrap transition-all flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
              {s}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            placeholder="Query security parameters or scan results (e.g. 'Is my file risky?')..."
            className="flex-1 bg-black/60 border border-cyber-border/30 rounded px-4 py-2 text-xs text-white focus:outline-none focus:border-cyber-cyan transition-all"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 bg-cyber-cyan text-black font-semibold rounded hover:shadow-glow-cyan active:scale-95 transition-all flex items-center justify-center shrink-0 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
}
