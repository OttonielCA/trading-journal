import { getTradeById, getTradePosition } from "@/lib/db";
import ChartPreview from "@/components/ChartPreview";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Link from "next/link";
import DeleteTradeButton from "@/components/DeleteTradeButton";
import { getTradeOutcome } from "@/lib/trade-status";
import { formatTradeDateTimeLong } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trade = await getTradeById(parseInt(id));
  if (!trade) notFound();

  const tradePosition = await getTradePosition(parseInt(id));
  const outcome = getTradeOutcome(trade);

  const dateStr = formatTradeDateTimeLong(trade.entry_time);

  const exitDate = trade.exit_time ? formatTradeDateTimeLong(trade.exit_time) : null;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-5xl xl:max-w-6xl 2xl:max-w-7xl mx-auto px-4 py-8">
        <PageHeader
          title={`TRADE #${tradePosition}`}
          metadata={`${trade.symbol} • ${trade.direction.toUpperCase()}`}
          backLink={{ href: "/trades", label: "All Trades" }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Core Trade Data */}
          <div className="border border-white/20 p-6">
            <h3 className="text-xs tracking-wider text-white/60 uppercase mb-4">
              Trade Details
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white/60">Symbol</span>
                <span className="font-semibold">{trade.symbol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Direction</span>
                <span
                  className={`text-xs tracking-wider ${
                    trade.direction === "long"
                      ? "text-[#22d3ee]"
                      : "text-[#fb7185]"
                  }`}
                >
                  {trade.direction.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Entry Price</span>
                <span className="tabular-nums">
                  ${trade.entry_price.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Exit Price</span>
                <span className="tabular-nums">
                  {trade.exit_price ? `$${trade.exit_price.toFixed(2)}` : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Lot Size</span>
                <span className="tabular-nums">{trade.lot_size || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Entry Time</span>
                <span className="text-sm text-white/80">{dateStr}</span>
              </div>
              {exitDate && (
                <div className="flex justify-between">
                  <span className="text-white/60">Exit Time</span>
                  <span className="text-sm text-white/80">{exitDate}</span>
                </div>
              )}
            </div>
          </div>

          {/* Risk Management */}
          <div className="border border-white/20 p-6">
            <h3 className="text-xs tracking-wider text-white/60 uppercase mb-4">
              Risk Management
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-white/60">Stop Loss</span>
                <span className="tabular-nums">
                  {trade.stop_loss_price
                    ? `$${trade.stop_loss_price.toFixed(2)}`
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Take Profit</span>
                <span className="tabular-nums">
                  {trade.take_profit_price
                    ? `$${trade.take_profit_price.toFixed(2)}`
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Risk %</span>
                <span className="tabular-nums">
                  {trade.risk_percent ? `${trade.risk_percent.toFixed(1)}%` : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Risk Amount</span>
                <span className="tabular-nums">
                  {trade.risk_amount ? `$${trade.risk_amount.toFixed(2)}` : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Risk:Reward</span>
                <span className="tabular-nums">
                  {trade.risk_reward_ratio
                    ? `1:${trade.risk_reward_ratio.toFixed(2)}`
                    : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Performance */}
        <div className="border border-white/20 p-6 mb-6">
          <h3 className="text-xs tracking-wider text-white/60 uppercase mb-4">
            Performance
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-white/60 text-sm mb-1">P&L</div>
              {trade.pnl !== null && trade.pnl !== undefined ? (
                <div
                  className={`text-2xl font-semibold tabular-nums ${
                    trade.pnl > 0
                      ? "text-[#22d3ee]"
                      : trade.pnl < 0
                      ? "text-[#fb7185]"
                      : ""
                  }`}
                >
                  {trade.pnl > 0 ? "+" : ""}${trade.pnl.toFixed(2)}
                </div>
              ) : (
                <div className="text-2xl text-white/40">—</div>
              )}
            </div>
            <div>
              <div className="text-white/60 text-sm mb-1">Result</div>
              <div className={`text-2xl font-semibold capitalize ${
                outcome === "win"
                  ? "text-[#22d3ee]"
                  : outcome === "loss"
                  ? "text-[#fb7185]"
                  : "text-white/60"
              }`}>
                {outcome === "break_even" ? "Break Even" : outcome}
              </div>
            </div>
            <div>
              <div className="text-white/60 text-sm mb-1">R-Multiple</div>
              {trade.r_multiple !== null && trade.r_multiple !== undefined ? (
                <div
                  className={`text-2xl font-semibold tabular-nums ${
                    trade.r_multiple > 0
                      ? "text-[#22d3ee]"
                      : trade.r_multiple < 0
                      ? "text-[#fb7185]"
                      : ""
                  }`}
                >
                  {trade.r_multiple > 0 ? "+" : ""}
                  {trade.r_multiple.toFixed(2)}R
                </div>
              ) : (
                <div className="text-2xl text-white/40">—</div>
              )}
            </div>
            <div>
              <div className="text-white/60 text-sm mb-1">Pips</div>
              {trade.pips !== null && trade.pips !== undefined ? (
                <div
                  className={`text-2xl font-semibold tabular-nums ${
                    trade.pips > 0
                      ? "text-[#22d3ee]"
                      : trade.pips < 0
                      ? "text-[#fb7185]"
                      : ""
                  }`}
                >
                  {trade.pips > 0 ? "+" : ""}
                  {trade.pips.toFixed(2)}
                </div>
              ) : (
                <div className="text-2xl text-white/40">—</div>
              )}
            </div>
          </div>
        </div>

        {/* Context */}
        {(trade.timeframe || trade.session || trade.setup_type || trade.emotional_state !== null) && (
          <div className="border border-white/20 p-6 mb-6">
            <h3 className="text-xs tracking-wider text-white/60 uppercase mb-4">
              Context
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {trade.timeframe && (
                <div>
                  <div className="text-white/60 text-sm mb-1">Timeframe</div>
                  <div className="text-white">{trade.timeframe}</div>
                </div>
              )}
              {trade.session && (
                <div>
                  <div className="text-white/60 text-sm mb-1">Session</div>
                  <div className="text-white">{trade.session}</div>
                </div>
              )}
              {trade.setup_type && (
                <div>
                  <div className="text-white/60 text-sm mb-1">Setup</div>
                  <div className="text-white">{trade.setup_type}</div>
                </div>
              )}
              {trade.emotional_state && (
                <div>
                  <div className="text-white/60 text-sm mb-1">Emotion</div>
                  <div className="text-white">{trade.emotional_state}</div>
                </div>
              )}
            </div>
            <div className="mt-4 flex items-center gap-2">
              <span className="text-white/60 text-sm">Followed Plan:</span>
              <span
                className={
                  trade.followed_plan ? "text-[#22d3ee]" : "text-[#fb7185]"
                }
              >
                {trade.followed_plan ? "Yes" : "No"}
              </span>
            </div>
          </div>
        )}

        {/* Notes and Tags */}
        {(trade.notes || trade.tags) && (
          <div className="border border-white/20 p-6 mb-6">
            {trade.tags && (
              <div className="mb-4">
                <h3 className="text-xs tracking-wider text-white/60 uppercase mb-3">
                  Tags
                </h3>
                <div className="flex gap-2 flex-wrap">
                  {trade.tags.split(",").map((tag, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 text-sm border border-white/20 text-white/80"
                    >
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {trade.notes && (
              <div>
                <h3 className="text-xs tracking-wider text-white/60 uppercase mb-3">
                  Notes
                </h3>
                <p className="text-white/80 whitespace-pre-wrap">
                  {trade.notes}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Chart */}
        {trade.chart_url && (
          <div className="border border-white/20 p-6 mb-6">
            <h3 className="text-xs tracking-wider text-white/60 uppercase mb-4">
              Chart
            </h3>
            <ChartPreview chartUrl={trade.chart_url} symbol={trade.symbol} />
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Link
            href={`/trades/${trade.id}/edit`}
            className="brutalist-button min-h-12 w-full text-center sm:w-auto"
          >
            Edit Trade
          </Link>
          <div className="sm:flex-none">
            <DeleteTradeButton tradeId={trade.id!} tradePosition={tradePosition} />
          </div>
        </div>
      </div>
    </div>
  );
}
