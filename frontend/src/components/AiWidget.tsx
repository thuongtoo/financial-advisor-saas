import { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Minus } from 'lucide-react';
import { chatWithAI, getMarketNews } from '../services/api';
import { supabase } from '../lib/supabase';

export function AiWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{id: string, role: string, content: string}[]>([
    { id: '1', role: 'assistant', content: 'Hi! I am FinAdvisor AI. I monitor your portfolio and market news. How can I help? *Not financial advice.*' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    const userMessage = { id: Date.now().toString(), role: 'user', content: userMsg };
    
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);

    try {
      // 1) Fetch Authenticated Context from Supabase
      const { data: { user } } = await supabase.auth.getUser();
      let profileStr = "Not Logged In";
      let holdingsStr = "No portfolio connected / Not logged in.";

      if (user) {
        // Fetch profile
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (profile) {
          profileStr = `Name: ${profile.full_name}, Risk Tolerance: ${profile.risk_tolerance}`;
        } else {
          profileStr = `User ID: ${user.id}`;
        }

        // Fetch portfolio & holdings
        const { data: portfolios } = await supabase.from('portfolios').select('id, name').eq('user_id', user.id).limit(1);
        if (portfolios && portfolios.length > 0) {
          const portfolio = portfolios[0];
          const { data: holdings } = await supabase.from('holdings').select('*').eq('portfolio_id', portfolio.id);
          
          if (holdings && holdings.length > 0) {
            holdingsStr = holdings.map(h => `- ${h.ticker}: ${h.quantity} shares, Avg Cost: $${h.average_cost}`).join('\n');
          } else {
            holdingsStr = `Portfolio "${portfolio.name}" is currently empty.`;
          }
        } else {
          holdingsStr = "User has not created a portfolio yet.";
        }
      }

      // 2) Fetch live market data
      const news = await getMarketNews();
      const topNews = news.slice(0, 3).map((n: any) => `- ${n.title}`).join('\n');
      
      // 3) Construct dense structured context
      const contextString = `
[User Profile Summary]
${profileStr}

[Portfolio Holdings]
${holdingsStr}

[Relevant Headlines]
${topNews}
      `.trim();

      const apiMessages = newMessages.map(m => ({ role: m.role, content: m.content }));
      const response = await chatWithAI(apiMessages, contextString);
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response
      }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sorry, I encountered an error checking the context. *Not financial advice.*"
      }]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '60px',
          height: '60px',
          borderRadius: '30px',
          backgroundColor: 'var(--primary-color)',
          color: 'white',
          border: 'none',
          boxShadow: '0 8px 16px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          zIndex: 9999,
          transition: 'transform 0.2s'
        }}
        onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
        onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        <Bot size={28} />
      </button>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      width: '380px',
      height: '550px',
      backgroundColor: 'var(--bg-color)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: '0 12px 24px rgba(0,0,0,0.3)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 9999,
      border: '1px solid var(--border-color)',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        backgroundColor: 'var(--panel-bg)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bot size={22} style={{ color: 'var(--primary-color)' }} />
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>FinAdvisor AI</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <Minus size={20} />
          </button>
          <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.map(m => (
          <div key={m.id} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{
              backgroundColor: m.role === 'user' ? 'var(--primary-color)' : 'var(--panel-bg)',
              color: m.role === 'user' ? 'white' : 'var(--text-primary)',
              padding: '12px 16px',
              borderRadius: '16px',
              borderBottomRightRadius: m.role === 'user' ? '4px' : '16px',
              borderBottomLeftRadius: m.role === 'assistant' ? '4px' : '16px',
              maxWidth: '85%',
              fontSize: '0.9rem',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap'
            }}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              backgroundColor: 'var(--panel-bg)',
              color: 'var(--text-primary)',
              padding: '12px 16px',
              borderRadius: '16px',
              borderBottomLeftRadius: '4px',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
               <div className="animate-pulse">Thinking...</div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{ padding: '12px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--panel-bg)' }}>
        <form onSubmit={handleSend} style={{ display: 'flex', gap: '8px' }}>
          <input 
            type="text" 
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about your portfolio..." 
            style={{
              flex: 1,
              padding: '10px 16px',
              borderRadius: '20px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-color)',
              color: 'var(--text-primary)',
              fontSize: '0.9rem'
            }}
          />
          <button 
            type="submit" 
            disabled={loading} 
            style={{
              backgroundColor: 'var(--primary-color)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.7 : 1
            }}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
