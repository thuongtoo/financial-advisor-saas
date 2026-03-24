import { useEffect, useRef } from 'react';

const FINNHUB_API_KEY = import.meta.env.VITE_FINNHUB_API_KEY;

export function useFinnhubSocket(symbols: string[], onPriceUpdate: (symbol: string, price: number) => void) {
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!FINNHUB_API_KEY || symbols.length === 0) return;

    const socket = new WebSocket(`wss://ws.finnhub.io?token=${FINNHUB_API_KEY}`);
    socketRef.current = socket;

    socket.addEventListener('open', () => {
      symbols.forEach(symbol => {
        socket.send(JSON.stringify({ type: 'subscribe', symbol }));
      });
    });

    socket.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'trade' && message.data) {
          // message.data is an array of trades. We'll process the latest one.
          message.data.forEach((trade: any) => {
            if (trade.p && trade.s) {
              onPriceUpdate(trade.s, trade.p);
            }
          });
        }
      } catch (err) {
        console.error('WebSocket parsing error', err);
      }
    });

    return () => {
      if (socket.readyState === WebSocket.OPEN) {
        symbols.forEach(symbol => {
          socket.send(JSON.stringify({ type: 'unsubscribe', symbol }));
        });
      }
      socket.close();
    };
  }, [symbols.join(',')]); // re-run if symbols array changes
}
