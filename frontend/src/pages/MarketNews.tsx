import { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { getMarketNews, getCompanyNews } from '../services/api';
import { Search } from 'lucide-react';

export function MarketNews() {
  const [news, setNews] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    async function loadNews() {
      const data = search.trim() 
        ? await getCompanyNews(search.toUpperCase())
        : await getMarketNews();
      
      if (active) setNews(data);
    }
    
    const timeoutId = setTimeout(loadNews, 500);
    return () => { active = false; clearTimeout(timeoutId); };
  }, [search]);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 className="text-2xl font-bold">Market News</h2>
        
        <div style={{ position: 'relative', width: '300px' }}>
          <Search size={18} className="text-secondary" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text" 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by ticker..." 
            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '999px', border: '1px solid var(--border-color)', backgroundColor: 'var(--panel-bg)', color: 'inherit' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
        {news.map(n => (
          <Card key={n.id} className="news-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <span style={{ padding: '0.25rem 0.5rem', backgroundColor: 'var(--bg-color)', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                {n.ticker}
              </span>
              <span className="text-xs text-secondary">{n.time} {n.source ? `• ${n.source}` : ''}</span>
            </div>
            <h3 className="text-lg font-bold" style={{ marginBottom: '1rem', lineHeight: 1.4 }}>{n.title}</h3>
            {n.url && (
              <a href={n.url} target="_blank" rel="noopener noreferrer" style={{ background: 'none', border: 'none', color: 'var(--primary-color)', cursor: 'pointer', fontWeight: 600, padding: 0 }}>
                Read full article →
              </a>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
