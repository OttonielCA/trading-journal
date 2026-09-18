"use client";

import { useEffect, useState } from "react";
import { parseChartUrl } from "@/lib/tradingview";
import { toExchangeSymbol } from "@/lib/calc";
import { getTheme, THEME_EVENT, type SpecTheme } from "@/lib/theme";

interface ChartPreviewProps {
  chartUrl: string;
  symbol: string;
}

const LINK_CLASS =
  "inline-flex items-center gap-1 font-data text-[11px] uppercase tracking-[0.14em] text-dim transition-colors hover:text-ink";

function useSpecTheme(): SpecTheme {
  const [theme, setTheme] = useState<SpecTheme>("dark");
  useEffect(() => {
    const sync = () => setTheme(getTheme());
    sync();
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);
  return theme;
}

export default function ChartPreview({ chartUrl, symbol }: ChartPreviewProps) {
  const parsed = parseChartUrl(chartUrl);
  const [imgError, setImgError] = useState(false);
  const theme = useSpecTheme();
  const tvTheme = theme === "paper" ? "light" : "dark";

  if (!parsed) {
    return null;
  }

  if (parsed.kind === "snapshot" && !imgError) {
    return (
      <div className="space-y-3">
        <a href={parsed.pageUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={parsed.imageUrl}
            alt="Trade chart snapshot"
            className="reg-marks w-full border border-hair"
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

  if (parsed.kind === "layout" || (parsed.kind === "snapshot" && imgError)) {
    return (
      <div className="space-y-3">
        <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
          <iframe
            src={`https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(
              toExchangeSymbol(symbol)
            )}&interval=D&theme=${tvTheme}&style=1&hide_side_toolbar=1&withdateranges=1`}
            className="absolute inset-0 h-full w-full border border-hair"
            style={{ minHeight: "300px" }}
            title={`Live chart for ${symbol}`}
            frameBorder="0"
            allowFullScreen
          />
        </div>
        <p className="font-data text-[10px] uppercase tracking-[0.12em] text-dim">
          Live chart for {symbol}. Saved drawings can&apos;t be embedded.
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

  if (parsed.kind === "embed") {
    return (
      <div className="space-y-3">
        <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
          <iframe
            src={parsed.embedUrl}
            className="absolute inset-0 h-full w-full border border-hair"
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
