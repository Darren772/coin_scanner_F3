import { useEffect, useRef } from 'react';

interface TradingViewChartProps {
  symbol: string; // e.g. "BTCUSDT"
}

declare global {
  interface Window {
    TradingView: {
      widget: new (config: object) => void;
    };
  }
}

export function TradingViewChart({ symbol }: TradingViewChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clear previous widget
    containerRef.current.innerHTML = '';

    const containerId = `tv-chart-${symbol}`;
    const container = document.createElement('div');
    container.id = containerId;
    container.style.width = '100%';
    container.style.height = '100%';
    containerRef.current.appendChild(container);

    const script = document.createElement('script')
    script.src = 'https://s3.tradingview.com/tv.js';
    script.async = true;
    script.onload = () => {
      if (window.TradingView && document.getElementById(containerId)) {
        new window.TradingView.widget({
          autosize: false,
          width: '100%',
          height: 650,
          symbol: `BINANCE:${symbol}.P`,
          interval: '240', // 4H
          timezone: 'Etc/UTC',
          theme: 'dark',
          style: '1',
          locale: 'en',
          toolbar_bg: '#111620',
          enable_publishing: false,
          hide_top_toolbar: false,
          hide_legend: false,
          allow_symbol_change: true,
          container_id: containerId,
          studies: ['RSI@tv-basicstudies', 'MACD@tv-basicstudies'],
          overrides: {
            'paneProperties.background': '#0a0d12',
            'paneProperties.backgroundType': 'solid',
            'scalesProperties.textColor': '#94a3b8',
          },
        });
      }
    };
    document.head.appendChild(script);

    return () => {
      // Remove the injected script tag
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
      // Wipe the widget container so a fresh one is created on next mount/symbol change
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [symbol]);

  return (
    <div
      ref={containerRef}
      className="w-full rounded-xl overflow-hidden"
      style={{ height: '650px' }}
    />
  );
}
