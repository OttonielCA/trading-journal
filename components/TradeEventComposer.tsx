"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Trade, TradeEventKind } from "@/lib/db";
import { addTradeEvent, removeTradeEvent } from "@/app/actions";
import { eventMeta } from "@/lib/events";
import {
  Check,
  ChevronDown,
  Plus,
  Scissors,
  ShieldCheck,
  Smile,
  Target,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

interface TradeEventComposerProps {
  trade: Trade;
}

type RowKey = "be" | "sl_moved" | "tp_moved" | "partial" | "emotion";

const EMOTIONS = ["Calm", "Confident", "Anxious", "Fearful", "FOMO", "Revenge"];
const PARTIAL_FRACTIONS: { label: string; value: number }[] = [
  { label: "¼", value: 0.25 },
  { label: "½", value: 0.5 },
  { label: "¾", value: 0.75 },
];

function parsePositive(value: string): number | null {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Compact numeric label for preset prices/sizes (trims float noise). */
function tidy(n: number): string {
  return String(parseFloat(n.toFixed(6)));
}

function ActionRow({
  icon,
  label,
  expanded,
  chevron,
  onPress,
  disabled = false,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  expanded: boolean;
  chevron: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-hair last:border-b-0">
      <button
        type="button"
        onClick={onPress}
        disabled={disabled}
        className="flex w-full items-center gap-3 py-3.5 text-left transition-colors hover:bg-ink/5 active:bg-ink/10 disabled:pointer-events-none disabled:opacity-50"
      >
        <span className="text-dim">{icon}</span>
        <span className="text-sm text-ink">{label}</span>
        <span className="ml-auto text-dim">{chevron}</span>
      </button>
      {expanded && <div className="space-y-3 pb-4">{children}</div>}
    </div>
  );
}

/**
 * Action-first live-management logging. A friendly note composer sits on top;
 * below it, plain-language rows for the common actions. The most frequent
 * action (stop to breakeven) is a single tap. Every log stays in place and
 * exposes an Undo, so logging a management session is low-friction.
 */
export default function TradeEventComposer({ trade }: TradeEventComposerProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [openRow, setOpenRow] = useState<RowKey | null>(null);
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastLogged, setLastLogged] = useState<string | null>(null);

  const dir = trade.direction === "long" ? 1 : -1;
  const initialStop = trade.stop_loss_price ?? null;
  const rDistance =
    initialStop != null && initialStop !== trade.entry_price
      ? Math.abs(trade.entry_price - initialStop)
      : null;
  const currentStop = trade.current_stop_price ?? initialStop;
  const currentTp =
    trade.current_take_profit_price ?? trade.take_profit_price ?? null;
  const currentSize = trade.current_lot_size ?? trade.lot_size ?? null;
  const entry = trade.entry_price;
  const beAlready = trade.breakeven_moved === true;

  useEffect(() => {
    if (!lastLogged) return;
    const t = setTimeout(() => setLastLogged(null), 2500);
    return () => clearTimeout(t);
  }, [lastLogged]);

  function toggleRow(row: RowKey) {
    setOpenRow((prev) => (prev === row ? null : row));
    setReason("");
    setPrice("");
    setSize("");
    if (row === "sl_moved") setPrice(currentStop != null ? tidy(currentStop) : "");
    if (row === "tp_moved") setPrice(currentTp != null ? tidy(currentTp) : "");
  }

  async function undo(id: number) {
    await removeTradeEvent(id);
    router.refresh();
    toast("Removed");
  }

  async function log(
    kind: TradeEventKind,
    fields: {
      body?: string | null;
      price?: number | null;
      fromPrice?: number | null;
      size?: number | null;
    }
  ) {
    if (trade.id == null || busy) return;
    setBusy(true);
    try {
      const res = await addTradeEvent({ tradeId: trade.id, kind, ...fields });
      if (!res.ok) {
        toast.error(res.error ?? "Could not log event");
        return;
      }
      setLastLogged(eventMeta(kind).label);
      setOpenRow(null);
      setPrice("");
      setSize("");
      setReason("");
      if (kind === "note") setNote("");
      router.refresh();
      toast.success("Logged", {
        description: `${trade.symbol} · ${eventMeta(kind).label}`,
        action:
          res.id != null
            ? { label: "Undo", onClick: () => void undo(res.id!) }
            : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  const rPreset = (mult: number) =>
    rDistance != null ? entry + dir * mult * rDistance : null;

  return (
    <div>
      {/* Note composer — the primary, friendly action. */}
      <div className="border border-hair p-3">
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && note.trim()) {
              e.preventDefault();
              void log("note", { body: note });
            }
          }}
          placeholder="What's happening with this trade?"
          className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
        />
        <button
          type="button"
          disabled={busy || !note.trim()}
          onClick={() => void log("note", { body: note })}
          className="btn btn-primary mt-3 min-h-11 w-full disabled:opacity-40"
        >
          Save note
        </button>
      </div>

      {lastLogged && (
        <div className="mt-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-dim">
          <Check className="h-3.5 w-3.5 text-gain" strokeWidth={2} />
          Logged {lastLogged}
        </div>
      )}

      {/* Action rows. */}
      <div className="mt-3 border-t border-hair">
        <ActionRow
          icon={
            beAlready ? (
              <Check className="h-4 w-4 text-gain" strokeWidth={2} />
            ) : (
              <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
            )
          }
          label={beAlready ? "Stop already at breakeven" : "Move stop to breakeven"}
          expanded={false}
          disabled={beAlready}
          chevron={
            beAlready ? null : <Plus className="h-4 w-4" strokeWidth={1.5} />
          }
          onPress={() =>
            void log("sl_moved", {
              price: entry,
              fromPrice: currentStop,
            })
          }
        />

        <ActionRow
          icon={<TrendingDown className="h-4 w-4" strokeWidth={1.5} />}
          label="Move stop"
          expanded={openRow === "sl_moved"}
          chevron={
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                openRow === "sl_moved" ? "rotate-180" : ""
              }`}
              strokeWidth={1.5}
            />
          }
          onPress={() => toggleRow("sl_moved")}
        >
          <input
            type="number"
            inputMode="decimal"
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            autoFocus
            className="field"
          />
          <div className="flex flex-wrap gap-1.5">
            {!beAlready && (
              <button
                type="button"
                onClick={() => setPrice(tidy(entry))}
                data-active={price === tidy(entry)}
                className="chip"
              >
                Breakeven
              </button>
            )}
            {[0.5, 1].map((mult) => {
              const v = rPreset(mult);
              if (v == null) return null;
              return (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setPrice(tidy(v))}
                  data-active={price === tidy(v)}
                  className="chip"
                >
                  +{mult}R
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            className="field sm:text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void log("sl_moved", {
                body: reason,
                price: parsePositive(price),
                fromPrice: currentStop,
              })
            }
            className="btn btn-primary min-h-11 w-full disabled:opacity-40"
          >
            {busy ? "Saving…" : "Log stop move"}
          </button>
        </ActionRow>

        <ActionRow
          icon={<Target className="h-4 w-4" strokeWidth={1.5} />}
          label="Move target"
          expanded={openRow === "tp_moved"}
          chevron={
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                openRow === "tp_moved" ? "rotate-180" : ""
              }`}
              strokeWidth={1.5}
            />
          }
          onPress={() => toggleRow("tp_moved")}
        >
          <input
            type="number"
            inputMode="decimal"
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            autoFocus
            className="field"
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setPrice(tidy(entry))}
              data-active={price === tidy(entry)}
              className="chip"
            >
              Entry
            </button>
            {(() => {
              const v = rPreset(2);
              if (v == null) return null;
              return (
                <button
                  type="button"
                  onClick={() => setPrice(tidy(v))}
                  data-active={price === tidy(v)}
                  className="chip"
                >
                  2R
                </button>
              );
            })()}
          </div>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            className="field sm:text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void log("tp_moved", {
                body: reason,
                price: parsePositive(price),
                fromPrice: currentTp,
              })
            }
            className="btn btn-primary min-h-11 w-full disabled:opacity-40"
          >
            {busy ? "Saving…" : "Log target move"}
          </button>
        </ActionRow>

        <ActionRow
          icon={<Scissors className="h-4 w-4" strokeWidth={1.5} />}
          label="Take partial profits"
          expanded={openRow === "partial"}
          chevron={
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                openRow === "partial" ? "rotate-180" : ""
              }`}
              strokeWidth={1.5}
            />
          }
          onPress={() => toggleRow("partial")}
        >
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="Size closed (lots)"
            autoFocus
            className="field"
          />
          {currentSize != null && (
            <div className="grid grid-cols-3 gap-1.5">
              {PARTIAL_FRACTIONS.map((f) => {
                const v = tidy(currentSize * f.value);
                return (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => setSize(v)}
                    data-active={size === v}
                    className="chip min-h-12 flex-col justify-center gap-0.5 text-base"
                  >
                    <span>{f.label}</span>
                    <span className="text-[10px] font-normal tracking-normal opacity-70">
                      {v}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <input
            type="number"
            inputMode="decimal"
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Exit price (optional)"
            className="field"
          />
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (optional)"
            className="field sm:text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void log("partial", {
                body: reason,
                price: parsePositive(price),
                size: parsePositive(size),
              })
            }
            className="btn btn-primary min-h-11 w-full disabled:opacity-40"
          >
            {busy ? "Saving…" : "Log partial"}
          </button>
        </ActionRow>

        <ActionRow
          icon={<Smile className="h-4 w-4" strokeWidth={1.5} />}
          label="How am I feeling?"
          expanded={openRow === "emotion"}
          chevron={
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                openRow === "emotion" ? "rotate-180" : ""
              }`}
              strokeWidth={1.5}
            />
          }
          onPress={() => toggleRow("emotion")}
        >
          <div className="flex flex-wrap gap-1.5">
            {EMOTIONS.map((emotion) => (
              <button
                key={emotion}
                type="button"
                disabled={busy}
                onClick={() => void log("emotion", { body: emotion })}
                className="chip"
              >
                {emotion}
              </button>
            ))}
          </div>
        </ActionRow>
      </div>
    </div>
  );
}
