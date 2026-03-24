import { useState, useEffect } from 'react';
import { useFinnhubSocket } from '../services/useFinnhubSocket';
import { Card } from '../components/Card';
import { getQuote } from '../services/api';
import { supabase } from '../lib/supabase';
import { Plus } from 'lucide-react';

export function Portfolio() {
  const [showAdd, setShowAdd] = useState(false);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [blinkers, setBlinkers] = useState<Record<string, 'up' | 'down'>>({});

  useFinnhubSocket(holdings.map(h => h.ticker), (symbol, price) => {
    setHoldings(prev => prev.map(h => {
      if (h.ticker === symbol && h.currentPrice !== price) {
        setBlinkers(b => ({ ...b, [symbol]: price > h.currentPrice ? 'up' : 'down' }));
        setTimeout(() => {
          setBlinkers(b => { const nb = {...b}; delete nb[symbol]; return nb; });
        }, 1000);
        return { ...h, currentPrice: price };
      }
      return h;
    }));
  });
  
  // Form State
  const [ticker, setTicker] = useState('');
  const [quantity, setQuantity] = useState('');
  const [averageCost, setAverageCost] = useState('');
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Ensure user has a valid portfolio container
      let portfolioId = null;
      const { data: portfolios } = await supabase.from('portfolios').select('id').eq('user_id', user.id).limit(1);
      
      if (portfolios && portfolios.length > 0) {
        portfolioId = portfolios[0].id;
      } else {
        // Create the first default portfolio for them
        const { data: newPort } = await supabase.from('portfolios').insert({ user_id: user.id, name: 'Main Portfolio' }).select('id').single();
        if (newPort) portfolioId = newPort.id;
      }

      if (portfolioId) {
        const { data: dbHoldings, error } = await supabase.from('holdings').select('*').eq('portfolio_id', portfolioId);
        
        if (dbHoldings && !error) {
          // Cross-reference with live Finnhub prices
          const updated = await Promise.all(dbHoldings.map(async (h: any) => {
            try {
              const quote = await getQuote(h.ticker);
              return { ...h, currentPrice: quote.c || h.average_cost };
            } catch(e) {
              return { ...h, currentPrice: h.average_cost };
            }
          }));
          setHoldings(updated);
        }
      }
    } catch (err) {
      console.error('Error fetching database holdings:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async () => {
    if (!ticker || !quantity || !averageCost) return;
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Verify Portfolio ID to attach holding to
      const { data: portfolios } = await supabase.from('portfolios').select('id').eq('user_id', user.id).limit(1);
      if (!portfolios || portfolios.length === 0) throw new Error("No portfolio found");

      // Insert or Update the Holding row in Supabase
      const { error } = await supabase.from('holdings').upsert({
        portfolio_id: portfolios[0].id,
        ticker: ticker.toUpperCase(),
        quantity: parseFloat(quantity),
        average_cost: parseFloat(averageCost),
      }, { onConflict: 'portfolio_id,ticker' }); // Allow updating if user adds the same ticker

      if (error) {
          console.error('Supabase write error:', error);
          alert('Failed to save position. Error: ' + error.message);
      } else {
          // Reset form and reload UI array
          setTicker('');
          setQuantity('');
          setAverageCost('');
          setShowAdd(false);
          await loadData();
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="text-2xl font-bold">My Portfolio</h2>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--primary-color)', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: 600 }}
        >
          <Plus size={18} /> Add Stock
        </button>
      </div>

      {showAdd && (
        <Card className="mb-4">
          <h3 className="text-lg font-bold mb-4">Add Manual Position</h3>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
              <label className="text-sm font-bold">Ticker Symbol</label>
              <input type="text" value={ticker} onChange={e => setTicker(e.target.value)} placeholder="e.g. AAPL" style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'inherit' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
              <label className="text-sm font-bold">Quantity (Shares)</label>
              <input type="number" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="0" style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'inherit' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
              <label className="text-sm font-bold">Avg Buy Price ($)</label>
              <input type="number" value={averageCost} onChange={e => setAverageCost(e.target.value)} placeholder="0.00" style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'inherit' }} />
            </div>
            <button 
                onClick={handleSave} 
                disabled={loading}
                style={{ padding: '0.5rem 1rem', backgroundColor: loading ? 'gray' : 'var(--success-color)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', cursor: loading ? 'default' : 'pointer', fontWeight: 600, height: '38px' }}
            >
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </Card>
      )}

      <Card>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                <th style={{ padding: '1rem 0.5rem' }}>Asset</th>
                <th style={{ padding: '1rem 0.5rem' }}>Shares</th>
                <th style={{ padding: '1rem 0.5rem' }}>Avg Price</th>
                <th style={{ padding: '1rem 0.5rem' }}>Current Price</th>
                <th style={{ padding: '1rem 0.5rem' }}>Total Value</th>
                <th style={{ padding: '1rem 0.5rem' }}>Total Return</th>
              </tr>
            </thead>
            <tbody>
              {holdings.length === 0 ? (
                <tr>
                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'gray' }}>
                        No holdings found in Database. Click "Add Stock" to begin!
                    </td>
                </tr>
              ) : holdings.map((h) => {
                const totalValue = h.quantity * h.currentPrice;
                const costBasis = h.quantity * h.average_cost;
                const totalReturn = totalValue - costBasis;
                const totalReturnPercent = costBasis > 0 ? (totalReturn / costBasis) * 100 : 0;
                const isPositive = totalReturn >= 0;

                return (
                  <tr key={h.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold' }}>{h.ticker}</td>
                    <td style={{ padding: '1rem 0.5rem' }}>{h.quantity}</td>
                    <td style={{ padding: '1rem 0.5rem' }}>${Number(h.average_cost).toFixed(2)}</td>
                    <td style={{ 
                      padding: '1rem 0.5rem', 
                      fontWeight: blinkers[h.ticker] ? 700 : 400,
                      transition: 'color 0.3s, background-color 0.3s',
                      backgroundColor: blinkers[h.ticker] === 'up' ? 'rgba(16, 185, 129, 0.2)' : blinkers[h.ticker] === 'down' ? 'rgba(239, 68, 68, 0.2)' : 'transparent',
                      color: blinkers[h.ticker] === 'up' ? 'var(--success-color)' : blinkers[h.ticker] === 'down' ? 'var(--danger-color)' : 'inherit'
                    }}>
                      ${Number(h.currentPrice).toFixed(2)}
                    </td>
                    <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold' }}>${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td style={{ padding: '1rem 0.5rem', fontWeight: 'bold', color: isPositive ? 'var(--success-color)' : 'var(--danger-color)' }}>
                      {isPositive ? '+' : ''}${totalReturn.toLocaleString(undefined, { minimumFractionDigits: 2 })} ({totalReturnPercent.toFixed(2)}%)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
