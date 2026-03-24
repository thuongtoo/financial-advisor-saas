import { useState, useEffect } from 'react';
import { Card } from '../components/Card';
import { MOCK_PORTFOLIO, MOCK_NEWS, MOCK_AI_INSIGHTS } from '../mockData';
import { getQuote, getMarketNews } from '../services/api';
import { TrendingUp, TrendingDown, Eye, Activity, Zap, PieChart as PieChartIcon } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export function Dashboard() {
  const [portfolio, setPortfolio] = useState(MOCK_PORTFOLIO);
  const [news, setNews] = useState<any[]>(MOCK_NEWS.slice(0, 3));
  const [historyData, setHistoryData] = useState<any[]>([]);

  useEffect(() => {
    async function loadDashboardData() {
      const marketNews = await getMarketNews();
      setNews(marketNews.slice(0, 3));

      let totalValue = 0;
      let dailyChange = 0;
      
      const updatedHoldings = await Promise.all(MOCK_PORTFOLIO.holdings.map(async h => {
        const quote = await getQuote(h.ticker);
        const currentPrice = quote.c || h.currentPrice;
        const change = quote.d || 0;
        
        totalValue += h.quantity * currentPrice;
        dailyChange += h.quantity * change;
        
        return { ...h, currentPrice };
      }));
      
      const dailyChangePercent = totalValue > 0 ? (dailyChange / (totalValue - dailyChange)) * 100 : 0;

      setPortfolio({
        ...MOCK_PORTFOLIO,
        totalValue,
        dailyChange,
        dailyChangePercent: parseFloat(dailyChangePercent.toFixed(2)),
        holdings: updatedHoldings
      });

      // Generate realistic looking mock historical data based on totalValue
      const baseValue = totalValue || 15000;
      const data = [];
      let currentVal = baseValue * 0.8; // start 20% lower 30 days ago
      for(let i=30; i>=0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        data.push({
          name: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          value: currentVal
        });
        currentVal += (Math.random() - 0.4) * (baseValue * 0.02); // Random walk
      }
      data[data.length - 1].value = baseValue; // Ensure last point is exactly today's value
      setHistoryData(data);
    }
    loadDashboardData();
  }, []);

  const isPositive = portfolio.dailyChange >= 0;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <span className="text-sm text-secondary">Last updated: Just now</span>
      </div>

      <div className="dashboard-grid">
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Activity className="text-primary" size={20} />
            <span className="text-secondary font-bold">Total Value</span>
          </div>
          <div className="text-2xl font-bold">${portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            {isPositive ? <TrendingUp className="text-success" size={20} /> : <TrendingDown className="text-danger" size={20} />}
            <span className="text-secondary font-bold">Daily Change</span>
          </div>
          <div className={`text-2xl font-bold ${isPositive ? 'text-success' : 'text-danger'}`}>
            {isPositive ? '+' : '-'}${Math.abs(portfolio.dailyChange).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 
            <span className="text-sm ml-2">({portfolio.dailyChangePercent}%)</span>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <Eye className="text-primary" size={20} />
            <span className="text-secondary font-bold">Watchlist</span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {portfolio.watchlist.map(ticker => (
              <span key={ticker} style={{ padding: '0.25rem 0.75rem', backgroundColor: 'var(--bg-color)', borderRadius: '999px', fontSize: '0.875rem', fontWeight: 600 }}>
                {ticker}
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* NEW CHARTS ROW */}
      <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr', marginTop: '1.5rem' }}>
        <Card title="Portfolio Performance (30 Days)" style={{ height: '350px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={historyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary-color)" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="var(--primary-color)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} tickFormatter={(value) => `$${value.toLocaleString()}`} />
              <Tooltip 
                contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
                itemStyle={{ color: 'var(--primary-color)', fontWeight: 'bold' }}
                formatter={(value: number) => [`$${value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, 'Value']}
              />
              <Area type="monotone" dataKey="value" stroke="var(--primary-color)" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Asset Allocation" style={{ height: '350px' }}>
          <ResponsiveContainer width="100%" height="85%">
            <PieChart>
              <Pie
                data={portfolio.holdings}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="quantity"
                nameKey="ticker"
              >
                {portfolio.holdings.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
                formatter={(value: number, name: string) => [`${value} shares`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem', marginTop: '-10px' }}>
             {portfolio.holdings.map((h, i) => (
               <div key={h.ticker} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                 <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: COLORS[i % COLORS.length] }}></div>
                 <span className="text-xs font-bold">{h.ticker}</span>
               </div>
             ))}
          </div>
        </Card>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: '2fr 1fr', marginTop: '1.5rem' }}>
        <Card style={{ 
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(168, 85, 247, 0.08) 100%)',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}>
          {/* Decorative background glow */}
          <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '200px', height: '200px', background: 'rgba(168, 85, 247, 0.15)', filter: 'blur(50px)', borderRadius: '50%' }}></div>
          
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', position: 'relative', zIndex: 1 }}>
              <div style={{ 
                background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', 
                padding: '0.5rem', 
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(168, 85, 247, 0.3)'
              }}>
                <Zap size={20} color="white" />
              </div>
              <h3 className="text-lg font-bold" style={{ background: 'linear-gradient(135deg, var(--primary-color) 0%, #a855f7 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                FinAdvisor Intelligence
              </h3>
            </div>
            
            <div style={{ position: 'relative', zIndex: 1, paddingLeft: '0.75rem', borderLeft: '3px solid rgba(168, 85, 247, 0.5)' }}>
              <p style={{ 
                lineHeight: 1.7, 
                fontSize: '1.05rem', 
                color: 'var(--text-color)',
                letterSpacing: '0.2px'
              }}>
                {MOCK_AI_INSIGHTS.split(/\b([A-Z]{2,5})\b/g).map((part, i) => {
                  if (/[A-Z]{2,5}/.test(part)) {
                    // Smart highlighting: TSLA is mentioned as underperforming in the mock
                    const isNegative = part === 'TSLA';
                    const color = isNegative ? '#ef4444' : '#6366f1';
                    const bg = isNegative ? 'rgba(239, 68, 68, 0.1)' : 'rgba(99, 102, 241, 0.1)';
                    return <span key={i} style={{ color, fontWeight: 700, backgroundColor: bg, padding: '2px 6px', borderRadius: '4px', margin: '0 2px' }}>{part}</span>;
                  }
                  return part;
                })}
              </p>
            </div>
          </div>
          
          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
            <p className="text-xs text-secondary" style={{ fontStyle: 'italic', opacity: 0.8 }}>*Not financial advice. AI generated insights.</p>
          </div>
        </Card>

        <Card title="Market Headlines">
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {news.map(n => (
              <li key={n.id} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="text-xs font-bold" style={{ color: 'var(--primary-color)' }}>{n.ticker}</span>
                  <span className="text-xs text-secondary">{n.time}</span>
                </div>
                {n.url ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>
                    <p className="text-sm font-bold mt-2">{n.title}</p>
                  </a>
                ) : (
                  <p className="text-sm font-bold mt-2">{n.title}</p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
