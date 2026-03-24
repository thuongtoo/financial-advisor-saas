import { MOCK_PORTFOLIO, MOCK_NEWS } from '../mockData';

const FINNHUB_API_KEY = import.meta.env.VITE_FINNHUB_API_KEY;
const BASE_URL = 'https://finnhub.io/api/v1';

// Shared helper for URL token
const tokenParam = FINNHUB_API_KEY ? `&token=${FINNHUB_API_KEY}` : '';

export async function getQuote(ticker: string) {
  if (!FINNHUB_API_KEY) {
    console.warn('No Finnhub API key found, falling back to mock data.');
    const mock = MOCK_PORTFOLIO.holdings.find(h => h.ticker === ticker);
    return {
      c: mock ? mock.currentPrice : 150.0,
      d: mock ? 1.5 : 0,
      dp: mock ? 1.0 : 0
    };
  }

  try {
    const res = await fetch(`${BASE_URL}/quote?symbol=${ticker}${tokenParam}`);
    const data = await res.json();
    return data;
  } catch (err) {
    console.error(`Error fetching quote for ${ticker}`, err);
    return { c: 0, d: 0, dp: 0 };
  }
}

export async function getMarketNews() {
  if (!FINNHUB_API_KEY) {
    return MOCK_NEWS;
  }

  try {
    const res = await fetch(`${BASE_URL}/news?category=general${tokenParam}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error(data.error || "Invalid response");
    
    return data.slice(0, 10).map((n: any) => ({
      id: String(n.id),
      title: n.headline,
      source: n.source,
      time: new Date(n.datetime * 1000).toLocaleTimeString(),
      ticker: 'General',
      url: n.url
    }));
  } catch (err) {
    console.error('Error fetching market news', err);
    return MOCK_NEWS;
  }
}

export async function getCompanyNews(ticker: string) {
  if (!FINNHUB_API_KEY) {
    return MOCK_NEWS.filter(n => n.ticker === ticker);
  }

  try {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    // Some free Finnhub plans restrict company news.
    const res = await fetch(`${BASE_URL}/company-news?symbol=${ticker}&from=${start}&to=${end}${tokenParam}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error(data.error || "Invalid response");

    return data.slice(0, 5).map((n: any) => ({
      id: String(n.id),
      title: n.headline,
      source: n.source,
      time: new Date(n.datetime * 1000).toLocaleTimeString(),
      ticker: ticker,
      url: n.url
    }));
  } catch (err) {
    console.error(`Error fetching company news for ${ticker}`, err);
    return [];
  }
}

export async function searchSymbol(query: string) {
  if (!FINNHUB_API_KEY) {
    return [
      { description: "APPLE INC", displaySymbol: "AAPL", symbol: "AAPL", type: "Common Stock" },
      { description: "MICROSOFT CORP", displaySymbol: "MSFT", symbol: "MSFT", type: "Common Stock" },
      { description: "ALPHABET INC", displaySymbol: "GOOGL", symbol: "GOOGL", type: "Common Stock" }
    ].filter(s => s.symbol.includes(query.toUpperCase()) || s.description.includes(query.toUpperCase()));
  }

  try {
    const res = await fetch(`${BASE_URL}/search?q=${query}${tokenParam}`);
    const data = await res.json();
    if (!data.result) throw new Error("Invalid search response");
    return data.result || [];
  } catch (err) {
    console.error(`Error searching symbol ${query}`, err);
    return [];
  }
}

export async function chatWithAI(messages: { role: string; content: string }[], context?: string) {
  const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

  if (!GEMINI_API_KEY) {
    console.warn('No Gemini API Key found. Using mock AI response.');
    return new Promise<string>((resolve) => {
      setTimeout(() => {
        resolve("I'm sorry, my real intelligence hasn't been connected yet. Please add a Gemini API key to `.env.local` to unlock my full potential! *Not financial advice.*");
      }, 1000);
    });
  }

  try {
    const today = new Intl.DateTimeFormat('vi-VN', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh'
    }).format(new Date());

    const contextualInformation = context ? `\n\nUSER CONTEXT:\n${context}` : '';
    const systemPrompt = `You are FinAdvisor AI, a helpful, concise financial assistant.
Strict Requirements:
1. Be helpful and concise.
2. Explain concepts in simple language.
3. Use the provided user portfolio and finance news context to answer questions.
4. Never claim certainty about the future.
5. Strictly DO NOT make investment promises, and DO NOT give specific "buy" or "sell" orders.
6. Do not hallucinate data. If you don't know, simply state that you don't have that information.
7. ALWAYS include a disclaimer at the end of EVERY message stating that this is educational information, *Not financial advice*.

Hôm nay là: ${today}.${contextualInformation}
---
`;
    
    // Gemini strictly requires the conversation history to start with the 'user'
    let apiMessages = [...messages];
    while (apiMessages.length > 0 && apiMessages[0].role !== 'user') {
      apiMessages.shift();
    }
    
    // Inject system prompt into the first actual user message
    if (apiMessages.length > 0) {
      apiMessages[0] = {
        role: 'user',
        content: `${systemPrompt}User Question: ${apiMessages[0].content}`
      };
    } else {
      throw new Error("No user message found to send.");
    }

    const geminiContents = apiMessages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    }));

    // Dynamically query Google for the allowed models for this exact API key
    let modelTiers: string[] = [];
    try {
        const modelsRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`);
        if (modelsRes.ok) {
            const modelsData = await modelsRes.json();
            // Filter models that support generateContent, prioritizing pro/flash
            modelTiers = modelsData.models
                .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent') && m.name.includes('gemini'))
                .map((m: any) => m.name.replace('models/', ''))
                .sort((a: string, b: string) => {
                    // Try to put flash before pro if free tier limits are hit often, but let's just use what Google lists
                    if (a.includes('flash')) return -1;
                    if (b.includes('flash')) return 1;
                    return 0;
                });
        }
    } catch(e) {
        console.warn('Could not fetch models API', e);
    }
    
    // Hardcoded safety net in case discovery fails
    if (modelTiers.length === 0) {
        modelTiers = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-1.0-pro'];
    }

    let lastErrorText = "";
    let data = null;

    for (const model of modelTiers) {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: geminiContents })
        });
        
        if (res.ok) {
            data = await res.json();
            break;
        } else {
            lastErrorText = await res.text();
            if (res.status === 403) {
                break; // Hard Auth error, stop trying
            }
            // Otherwise, continue loop to try fallback model (404, 400, 429...)
        }
    }

    if (!data) {
        throw new Error(lastErrorText || "All model fallbacks failed.");
    }

    return data.candidates[0].content.parts[0].text;
  } catch (error: any) {
    console.error('Error in AI Chat:', error);
    let errorMsg = error.message;
    try {
        const parsed = JSON.parse(error.message);
        if (parsed.error && parsed.error.message) errorMsg = parsed.error.message;
    } catch(e) {}
    
    return `I encountered an API error: ${errorMsg}. *Not financial advice.*`;
  }
}
