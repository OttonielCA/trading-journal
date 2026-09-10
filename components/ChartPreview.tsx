"use client";

import { useState } from "react";
import { parseChartUrl } from "@/lib/tradingview";
import { toExchangeSymbol } from "@/lib/calc";

interface ChartPreviewProps {
  chartUrl: string;
  symbol: string;
}

const LINK_CLASS =
  "inline-block text-sm text-[#22d3ee] hover:text-[#38bdf8] transition-colors";

function WidgetFrame({ symbol }: { symbol: string }) {
  const widgetUrl = `https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(
    toExchangeSymbol(symbol)
  )}&interval=D&theme=dark&style=1&hide_side_toolbar=1&withdateranges=1`;
  return (
    <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
      <iframe
        src={widgetUrl}
        className="absolute inset-0 w-full h-full border border-white/10"
        style={{ minHeight: "300px" }}
        title={`Live chart for ${symbol}`}
        frameBorder="0"
        allowFullScreen
      />
    </div>
  );
}

export default function ChartPreview({ chartUrl, symbol }: ChartPreviewProps) {
  const parsed = parseChartUrl(chartUrl);
  const [imgError, setImgError] = useState(false);

  if (!parsed) {
    return null;
  }

  // Snapshot: render the CDN image directly, fall back to a link if it fails
  if (parsed.kind === "snapshot" && !imgError) {
    return (
      <div className="space-y-3">
        <a href={parsed.pageUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={parsed.imageUrl}
            alt="Trade chart snapshot"
            className="w-full border border-white/10"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
          />
        </a>
        <a
          href={parsed.pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          Open in TradingView ↗
        </a>
      </div>
    );
  }

  // Saved chart layout: can't be iframed, show a live widget for the symbol
  if (parsed.kind === "layout" || (parsed.kind === "snapshot" && imgError)) {
    return (
      <div className="space-y-3">
        <WidgetFrame symbol={symbol} />
        <p className="text-xs text-white/40">
          Live chart for {symbol}. Saved drawings can&apos;t be embedded — open
          the original to view them.
        </p>
        <a
          href={parsed.pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          Open original chart ↗
        </a>
      </div>
    );
  }

  // Genuinely embeddable TradingView page
  if (parsed.kind === "embed") {
    return (
      <div className="space-y-3">
        <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
          <iframe
            src={parsed.embedUrl}
            className="absolute inset-0 w-full h-full border border-white/10"
            style={{ minHeight: "300px" }}
            title="TradingView chart"
            frameBorder="0"
            allowFullScreen
          />
        </div>
        <a
          href={chartUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          Open in TradingView ↗
        </a>
      </div>
    );
  }

  // Anything else: plain link
  return (
    <a
      href={parsed.pageUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={LINK_CLASS}
    >
      View chart ↗
    </a>
  );
}
