export const MOCK_PORTFOLIO = {
  totalValue: 124500.50,
  dailyChange: 1205.25,
  dailyChangePercent: 0.98,
  holdings: [
    { id: '1', ticker: 'AAPL', quantity: 50, avgBuyPrice: 150.00, currentPrice: 175.50 },
    { id: '2', ticker: 'MSFT', quantity: 30, avgBuyPrice: 280.00, currentPrice: 330.20 },
    { id: '3', ticker: 'GOOGL', quantity: 100, avgBuyPrice: 110.00, currentPrice: 140.10 },
    { id: '4', ticker: 'TSLA', quantity: 20, avgBuyPrice: 200.00, currentPrice: 180.50 },
  ],
  watchlist: ['NVDA', 'AMD', 'AMZN']
};

export const MOCK_NEWS = [
  { id: '1', title: 'Tech stocks rally on AI optimism', source: 'MarketWatch', time: '2h ago', ticker: 'General' },
  { id: '2', title: 'Apple expected to announce new hardware services', source: 'Bloomberg', time: '4h ago', ticker: 'AAPL' },
  { id: '3', title: 'Federal Reserve hints at keeping rates steady', source: 'Reuters', time: '5h ago', ticker: 'General' },
  { id: '4', title: 'Tesla faces new regulatory scrutiny in Europe', source: 'Wall Street Journal', time: '7h ago', ticker: 'TSLA' },
];

export const MOCK_AI_INSIGHTS = "Your portfolio is up today primarily driven by a strong rally in the tech sector, specifically MSFT and APPL. Consider reviewing your TSLA position as it continues to underperform relative to your entry price.";

export const MOCK_CHAT_HISTORY = [
  { role: 'assistant', content: 'Hello! I am your AI Financial Advisor. How can I help you understand your portfolio or the markets today?\n\n*Not financial advice.*' },
];
