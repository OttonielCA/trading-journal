/**
 * Classifies a pasted chart URL so each kind can be rendered correctly.
 *
 * - Snapshot links (/x/{id}) are regular pages; the actual image lives on the
 *   TradingView CDN at s3.tradingview.com/snapshots/{first-letter}/{id}.png.
 *   They CANNOT be iframed.
 * - Chart-layout links (/chart/{id}) can never be iframed (TradingView blocks
 *   framing); render a widget for the same symbol instead + link out.
 * - /embed/{id} is a genuine embeddable TradingView path.
 */
export type ParsedChartUrl =
  | { kind: "snapshot"; imageUrl: string; pageUrl: string }
  | { kind: "layout"; pageUrl: string }
  | { kind: "embed"; embedUrl: string }
  | { kind: "link"; pageUrl: string };

export function parseChartUrl(chartUrl: string): ParsedChartUrl | null {
  try {
    const url = new URL(chartUrl);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "tradingview.com" && !host.endsWith(".tradingview.com")) {
      return { kind: "link", pageUrl: chartUrl };
    }

    const parts = url.pathname.split("/").filter(Boolean);

    // Snapshot image link: https://www.tradingview.com/x/{id}/
    if (parts[0] === "x" && parts[1]) {
      const id = parts[1];
      return {
        kind: "snapshot",
        imageUrl: `https://s3.tradingview.com/snapshots/${id[0].toLowerCase()}/${id}.png`,
        pageUrl: chartUrl,
      };
    }

    // Saved chart layout link: https://www.tradingview.com/chart/{id}/
    if (parts[0] === "chart" && parts[1]) {
      return { kind: "layout", pageUrl: chartUrl };
    }

    // Already an embed URL: https://www.tradingview.com/embed/{id}/
    if (parts[0] === "embed") {
      return { kind: "embed", embedUrl: chartUrl };
    }

    return { kind: "link", pageUrl: chartUrl };
  } catch {
    return null;
  }
}
