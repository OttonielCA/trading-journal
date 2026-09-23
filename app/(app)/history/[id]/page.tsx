import { cookies } from "next/headers";
import { getTradeById, getTradePosition, getTradeEvents } from "@/lib/db";
import { requireUser } from "@/lib/supabase/server";
import ChartPreview from "@/components/ChartPreview";
import { notFound } from "next/navigation";
import PageTransition from "@/components/PageTransition";
import Link from "next/link";
import DeleteTradeButton from "@/components/DeleteTradeButton";
import LogAgainButton from "@/components/LogAgainButton";
import TradeEventTimeline from "@/components/TradeEventTimeline";
import TradeEventComposer from "@/components/TradeEventComposer";
import PlannedTradeActions from "@/components/PlannedTradeActions";
import { getTradeOutcome, getTradeStage, isTradeClosed } from "@/lib/trade-status";
import { getProfile } from "@/lib/profile";
import { formatMoney } from "@/lib/money";
import { formatPrice } from "@/components/analytics/format";
import {
  TZ_COOKIE,
  formatTradeDateTimeLong,
  parseTimeZoneCookie,
} from "@/lib/dates";

export const dynamic = "force-dynamic";

function outcomeClass(outcome: string): string {
  return outcome === "win"
    ? "text-gain"
    : outcome === "loss"
      ? "text-loss"
      : "text-be";
}

function SpecRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-hair py-3 last:border-b-0">
      <span className="spec-label">{label}</span>
      <span className={`data text-sm ${className}`}>{value}</span>
    </div>
  );
}

function Panel({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="reg-marks border border-hair bg-panel p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between border-b border-hair pb-3">
        <span className="spec-label-strong">{title}</span>
        {meta && <span className="spec-label">{meta}</span>}
      </div>
      {children}
    </section>
  );
}

export default async function TradeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const trade = await getTradeById(user.id, parseInt(id));
  if (!trade) notFound();

  const tradePosition = await getTradePosition(user.id, parseInt(id));
  const events = await getTradeEvents(user.id, trade.id!);
  const timeZone = parseTimeZoneCookie(
    (await cookies()).get(TZ_COOKIE)?.value
  );
  const profile = await getProfile(user.id);
  const currency = profile?.base_currency ?? null;
  const outcome = getTradeOutcome(trade);
  const closed = isTradeClosed(trade);
  const stage = getTradeStage(trade);
  const stageLabel =
    stage === "planned"
      ? "Planned"
      : stage === "not_entered"
        ? "No Entry"
        : outcome === "break_even"
          ? "Break Even"
          : outcome;
  const stageTone =
    stage === "planned" || stage === "not_entered"
      ? "text-dim"
      : outcomeClass(outcome);
  const dateStr = formatTradeDateTimeLong(trade.entry_time, timeZone);
  const exitDate = trade.exit_time
    ? formatTradeDateTimeLong(trade.exit_time, timeZone)
    : null;

  const hasRisk =
    trade.stop_loss_price ||
    trade.take_profit_price ||
    trade.risk_percent ||
    trade.risk_amount ||
    trade.risk_reward_ratio;

  const hasContext =
    trade.timeframe ||
    trade.session ||
    trade.setup_type ||
    trade.emotional_state ||
    trade.followed_plan != null;

  return (
    <PageTransition className="bg-page text-ink">
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:pb-8 xl:max-w-6xl 2xl:max-w-7xl">
        {/* Result banner */}
        <div className="reg-marks mb-6 border border-hair bg-panel">
          <div className="flex items-center justify-between border-b border-hair px-5 py-3">
            <span className="data text-2xl font-semibold tracking-tight">
              {trade.symbol}
            </span>
            <span
              className={`stamp ${stageTone}`}
            >
              {stageLabel}
            </span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-hair sm:grid-cols-4">
            <div className="p-4">
              <div className="spec-label">P&L</div>
              <div
                className={`data mt-2 text-2xl font-semibold ${outcomeClass(
                  outcome
                )}`}
              >
                {trade.pnl !== null && trade.pnl !== undefined
                  ? formatMoney(trade.pnl, currency, { sign: true })
                  : "—"}
              </div>
            </div>
            <div className="p-4">
              <div className="spec-label">R-Multiple</div>
              <div
                className={`data mt-2 text-2xl font-semibold ${
                  trade.r_multiple && trade.r_multiple > 0
                    ? "text-gain"
                    : trade.r_multiple && trade.r_multiple < 0
                      ? "text-loss"
                      : "text-dim"
                }`}
              >
                {trade.r_multiple !== null && trade.r_multiple !== undefined
                  ? `${trade.r_multiple > 0 ? "+" : ""}${trade.r_multiple.toFixed(2)}R`
                  : "—"}
              </div>
            </div>
            <div className="p-4">
              <div className="spec-label">Pips</div>
              <div
                className={`data mt-2 text-2xl font-semibold ${
                  trade.pips && trade.pips > 0
                    ? "text-gain"
                    : trade.pips && trade.pips < 0
                      ? "text-loss"
                      : "text-dim"
                }`}
              >
                {trade.pips !== null && trade.pips !== undefined
                  ? `${trade.pips > 0 ? "+" : ""}${trade.pips.toFixed(2)}`
                  : "—"}
              </div>
            </div>
            <div className="p-4">
              <div className="spec-label">Side</div>
              <div
                className={`mt-2 font-data text-lg uppercase ${
                  trade.direction === "long" ? "text-gain" : "text-loss"
                }`}
              >
                {trade.direction}
              </div>
            </div>
          </div>
        </div>

        {stage === "planned" && (
          <div className="reg-marks mb-6 border border-hair bg-panel p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hair pb-3">
              <span className="spec-label-strong">Waiting for Entry</span>
              <span className="spec-label">Planned</span>
            </div>
            <p className="mb-4 text-sm leading-relaxed text-dim">
              This setup has not been entered. Mark it entered at the planned
              price when it fills, or archive it as a no-entry setup.
            </p>
            <PlannedTradeActions trade={trade} />
          </div>
        )}

        {stage === "not_entered" && (
          <div className="reg-marks mb-6 border border-hair bg-panel p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-hair pb-3">
              <span className="spec-label-strong">No Entry</span>
              <span className="spec-label">Archived setup</span>
            </div>
            <p className="text-sm leading-relaxed text-dim">
              This setup never triggered and was archived — a valid plan with no
              fill. It still counts toward setup analytics. Use Edit to restore
              it to planned if needed.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Trade Details">
            <SpecRow label="Entry Price" value={`$${formatPrice(trade.entry_price)}`} />
            <SpecRow
              label="Final Close"
              value={trade.exit_price ? `$${formatPrice(trade.exit_price)}` : "—"}
            />
            <SpecRow label="Size" value={trade.lot_size || "—"} />
            <SpecRow label="Entry Time" value={dateStr} />
            <SpecRow label="Close Time" value={exitDate ?? "—"} />
          </Panel>

          <Panel title="Risk Management">
            {hasRisk ? (
              <>
                <SpecRow
                  label="Stop Loss"
                  value={
                    trade.stop_loss_price
                      ? `$${formatPrice(trade.stop_loss_price)}`
                      : "—"
                  }
                />
                {trade.current_stop_price != null && (
                  <SpecRow
                    label="Current Stop"
                    value={`$${formatPrice(trade.current_stop_price)}`}
                  />
                )}
                <SpecRow
                  label="Take Profit"
                  value={
                    trade.take_profit_price
                      ? `$${formatPrice(trade.take_profit_price)}`
                      : "—"
                  }
                />
                <SpecRow
                  label="Risk %"
                  value={
                    trade.risk_percent ? `${trade.risk_percent.toFixed(1)}%` : "—"
                  }
                />
                <SpecRow
                  label="Risk Amount"
                  value={
                    trade.risk_amount
                      ? formatMoney(trade.risk_amount, currency)
                      : "—"
                  }
                />
                <SpecRow
                  label="Risk : Reward"
                  value={
                    trade.risk_reward_ratio
                      ? `1:${trade.risk_reward_ratio.toFixed(2)}`
                      : "—"
                  }
                />
              </>
            ) : (
              <p className="py-2 text-sm text-dim">
                No risk parameters were recorded for this trade.
              </p>
            )}
          </Panel>
        </div>

        {hasContext && (
          <div className="mt-6">
            <Panel title="Context">
              <div className="flex flex-wrap gap-2">
                {trade.timeframe && (
                  <span className="stamp text-ink">{trade.timeframe}</span>
                )}
                {trade.session && (
                  <span className="stamp text-ink">{trade.session}</span>
                )}
                {trade.setup_type && (
                  <span className="stamp text-ink">{trade.setup_type}</span>
                )}
                {trade.emotional_state && (
                  <span className="stamp text-ink">
                    {trade.emotional_state}
                  </span>
                )}
                {trade.followed_plan != null && (
                  <span
                    className={`stamp ${
                      trade.followed_plan ? "text-gain" : "text-loss"
                    }`}
                  >
                    {trade.followed_plan ? "Plan Followed" : "Plan Broken"}
                  </span>
                )}
              </div>
            </Panel>
          </div>
        )}

        <div className="mt-6">
          <Panel title="Management" meta={`${events.length} event${events.length === 1 ? "" : "s"}`}>
            <TradeEventTimeline
              events={events}
              timeZone={timeZone}
              emptyLabel="No activity recorded for this trade."
            />
            {stage === "planned" || stage === "not_entered" ? (
              <p className="mt-4 border-t border-hair pt-4 text-sm text-dim">
                Management logging opens once this setup is entered.{" "}
                <Link
                  href={`/history/${trade.id}/edit`}
                  className="text-ink underline underline-offset-4"
                >
                  Edit the trade
                </Link>{" "}
                to adjust its details.
              </p>
            ) : closed ? (
              <p className="mt-4 border-t border-hair pt-4 text-sm text-dim">
                This trade is closed — management is locked.{" "}
                <Link
                  href={`/history/${trade.id}/edit`}
                  className="text-ink underline underline-offset-4"
                >
                  Edit the trade
                </Link>{" "}
                to adjust its log.
              </p>
            ) : (
              <div className="mt-4 border-t border-hair pt-4">
                <TradeEventComposer trade={trade} />
              </div>
            )}
          </Panel>
        </div>

        {(trade.notes || trade.tags) && (
          <div className="mt-6">
            <Panel title="Journal">
              {trade.tags && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {trade.tags.split(",").map((tag, i) => (
                    <span
                      key={i}
                      className="border border-hair px-2 py-1 font-data text-[10px] uppercase tracking-[0.1em] text-dim"
                    >
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}
              {trade.notes && (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink/90">
                  {trade.notes}
                </p>
              )}
            </Panel>
          </div>
        )}

        {trade.chart_url && (
          <div className="mt-6">
            <Panel title="Chart">
              <ChartPreview chartUrl={trade.chart_url} symbol={trade.symbol} />
            </Panel>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:gap-4">
          <Link
            href={`/history/${trade.id}/edit`}
            className="btn btn-primary min-h-12 w-full sm:w-auto sm:px-8"
          >
            Edit Trade
          </Link>
          <LogAgainButton trade={trade} />
          <div className="sm:flex-none">
            <DeleteTradeButton
              tradeId={trade.id!}
              tradePosition={tradePosition}
            />
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
