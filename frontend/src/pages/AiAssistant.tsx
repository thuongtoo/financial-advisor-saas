import { useState, useRef, useEffect } from 'react';
import { Card } from '../components/Card';
import { Send, Bot } from 'lucide-react';
import { chatWithAI, getMarketNews } from '../services/api';
import { supabase } from '../lib/supabase';

export function AiAssistant() {
  const [messages, setMessages] = useState<{id: string, role: string, content: string}[]>([
    { id: '1', role: 'assistant', content: 'Hello! I am FinAdvisor AI. How can I help you analyze the market or your portfolio today? *Not financial advice.*' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    const userMessage = { id: Date.now().toString(), role: 'user', content: userMsg };
    
    // Add user message to UI
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);

    try {
      // Send to API with Deep DB Context
      const apiMessages = newMessages.map(m => ({ role: m.role, content: m.content }));
      
      const { data: { user } } = await supabase.auth.getUser();
      let profileStr = "Not Logged In";
      let holdingsStr = "No portfolio connected / Not logged in.";

      if (user) {
        // Fetch profile
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (profile) {
          profileStr = `Name: ${profile.full_name || 'Unknown'}, Risk Tolerance: ${profile.risk_tolerance || 'moderate'}`;
        }

        // Fetch portfolio & holdings
        const { data: portfolios } = await supabase.from('portfolios').select('id, name').eq('user_id', user.id).limit(1);
        if (portfolios && portfolios.length > 0) {
          const portfolio = portfolios[0];
          const { data: holdings } = await supabase.from('holdings').select('*').eq('portfolio_id', portfolio.id);
          
          if (holdings && holdings.length > 0) {
            holdingsStr = holdings.map((h: any) => `- ${h.ticker}: ${h.quantity} shares, Avg Cost: $${h.average_cost}`).join('\n');
          } else {
            holdingsStr = `Portfolio "${portfolio.name}" is currently empty.`;
          }
        } else {
          holdingsStr = "User has not created a portfolio yet.";
        }
      }

      const news = await getMarketNews();
      const topNews = news.slice(0, 3).map((n: any) => `- ${n.title}`).join('\n');
      
      const contextString = `
[User Profile Summary]
${profileStr}

[Portfolio Holdings]
${holdingsStr}

[Relevant Headlines]
${topNews}
      `.trim();

      const response = await chatWithAI(apiMessages, contextString);
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Sorry, I encountered an error. *Not financial advice.*"
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 100px)' }}>
      <h2 className="text-2xl font-bold mb-4">AI Assistant</h2>
      <Card style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {messages.map(m => (
            <div key={m.id} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', flexDirection: m.role === 'user' ? 'row-reverse' : 'row' }}>
              <div style={{ backgroundColor: m.role === 'user' ? 'var(--primary-color)' : 'var(--border-color)', color: m.role === 'user' ? 'white' : 'var(--text-primary)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-lg)', maxWidth: '80%', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                {m.role === 'assistant' && <Bot size={20} style={{ marginTop: '0.25rem', color: 'var(--primary-color)' }} />}
                <div style={{ lineHeight: 1.5, fontSize: '0.9375rem', whiteSpace: 'pre-wrap' }}>{m.content}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
               <div style={{ backgroundColor: 'var(--border-color)', color: 'var(--text-primary)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-lg)', maxWidth: '80%', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <Bot size={20} style={{ color: 'var(--primary-color)' }} />
                <div style={{ fontSize: '0.9375rem' }}>Thinking...</div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)' }}>
          <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about your portfolio or market trends..." 
              style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: '999px', border: '1px solid var(--border-color)', backgroundColor: 'var(--panel-bg)', color: 'inherit' }}
            />
            <button type="submit" disabled={loading} style={{ backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '50%', width: '45px', height: '45px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
              <Send size={18} />
            </button>
          </form>
          <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
            <span className="text-xs text-secondary">AI predictions are *not financial advice*. Always do your own research.</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
