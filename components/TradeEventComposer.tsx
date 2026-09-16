"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Trade, TradeEventKind } from "@/lib/db";
import { addTradeEvents, removeTradeEvents } from "@/app/actions";
import { eventMeta, toneClass } from "@/lib/events";
import { fromLocalDatetimeInput, toLocalDatetimeInput } from "@/lib/dates";
import { formatPrice } from "@/components/analytics/format";
import {
  Check,
  ChevronDown,
  Plus,
  Scissors,
  ShieldCheck,
  Smile,
  Target,
  TrendingDown,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface TradeEventComposerProps {
  trade: Trade;
  /** Show a "When" field so a management entry can be backdated (edit mode). */
  allowTimestamp?: boolean;
}

type RowKey = "be" | "sl_moved" | "tp_moved" | "partial" | "emotion";

/** A staged management entry, committed with the rest of the draft at once. */
interface DraftEvent {
  uid: string;
  kind: TradeEventKind;
  body?: string | null;
  price?: number | null;
  fromPrice?: number | null;
  size?: number | null;
}

const EMOTIONS = ["Calm", "Confident", "Anxious", "Fearful", "FOMO", "Revenge"];
const PARTIAL_FRACTIONS: { label: string; value: number }[] = [
  { label: "¼", value: 0.25 },
  { label: "½", value: 0.5 },
  { label: "¾", value: 0.75 },
];

let draftSeq = 0;
function draftUid(): string {
  draftSeq += 1;
  return `d${draftSeq}`;
}

function parsePositive(value: string): number | null {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Compact numeric label for preset prices/sizes (trims float noise). */
function tidy(n: number): string {
  return String(parseFloat(n.toFixed(6)));
}

/** The current wall-clock time as a `datetime-local` value, in the browser zone. */
function localNowInput(): string {
  return toLocalDatetimeInput(Math.floor(Date.now() / 1000));
}

/** One-line summary of a staged event for the draft list. */
function draftDetail(event: DraftEvent): string | null {
  const parts: string[] = [];

  if (
    (event.kind === "sl_moved" || event.kind === "tp_moved") &&
    event.fromPrice != null &&
    event.price != null
  ) {
    parts.push(`$${formatPrice(event.fromPrice)} → $${formatPrice(event.price)}`);
  } else if (event.price != null) {
    parts.push(`$${formatPrice(event.price)}`);
  }

  if (event.size != null) parts.push(`${event.size} lot`);

  const body = event.body?.trim();
  if (body) parts.push(body);

  return parts.length > 0 ? parts.join(" · ") : null;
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
        className="flex w-full items-center gap-3 py-3.5 text-left transition-[background-color,transform] duration-150 hover:-translate-y-px hover:bg-ink/5 active:translate-y-0 active:bg-ink/10 disabled:pointer-events-none disabled:opacity-50"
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
 * below it, plain-language rows for the common actions. Every entry stages into
 * a draft so a whole management session (move stop + take partial + tag an
 * emotion…) commits together with one timestamp and a single Undo.
 */
export default function TradeEventComposer({
  trade,
  allowTimestamp = false,
}: TradeEventComposerProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [openRow, setOpenRow] = useState<RowKey | null>(null);
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");
  const [reason, setReason] = useState("");
  const [when, setWhen] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<DraftEvent[]>([]);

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
  const bePending = pending.some(
    (event) => event.kind === "sl_moved" && event.price === entry
  );
  const beSettled = beAlready || bePending;

  useEffect(() => {
    if (!allowTimestamp) return;
    // Seed the "When" field with the browser's clock after hydration so SSR
    // (server zone) can't produce a mismatch. Empty stays "now" on the server.
    /* eslint-disable react-hooks/set-state-in-effect -- browser-local value must be set after hydration */
    setWhen((prev) => prev || localNowInput());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [allowTimestamp]);

  function stage(
    kind: TradeEventKind,
    fields: Omit<DraftEvent, "uid" | "kind"> = {}
  ) {
    setPending((prev) => [...prev, { uid: draftUid(), kind, ...fields }]);
  }

  function removeDraft(uid: string) {
    setPending((prev) => prev.filter((event) => event.uid !== uid));
  }

  function resetRow() {
    setPrice("");
    setSize("");
    setReason("");
    setOpenRow(null);
  }

  function toggleRow(row: RowKey) {
    setOpenRow((prev) => (prev === row ? null : row));
    setReason("");
    setPrice("");
    setSize("");
    if (row === "sl_moved")
      setPrice(currentStop != null ? tidy(currentStop) : "");
    if (row === "tp_moved") setPrice(currentTp != null ? tidy(currentTp) : "");
  }

  function stageNote() {
    const body = note.trim();
    if (!body) return;
    stage("note", { body });
    setNote("");
  }

  async function undoBatch(ids: number[]) {
    await removeTradeEvents(ids);
    router.refresh();
    toast("Removed");
  }

  async function commit() {
    if (trade.id == null || busy || pending.length === 0) return;
    setBusy(true);
    const count = pending.length;
    try {
      const createdAt = allowTimestamp ? fromLocalDatetimeInput(when) : null;
      const res = await addTradeEvents({
        tradeId: trade.id,
        events: pending.map(({ kind, body, price, fromPrice, size }) => ({
          kind,
          body,
          price,
          fromPrice,
          size,
        })),
        createdAt,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not log events");
        return;
      }
      setPending([]);
      if (allowTimestamp) setWhen(localNowInput());
      router.refresh();
      toast.success(`Logged ${count} action${count === 1 ? "" : "s"}`, {
        description: trade.symbol,
        action:
          res.ids && res.ids.length > 0
            ? { label: "Undo", onClick: () => void undoBatch(res.ids!) }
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
      {allowTimestamp && (
        <div className="mb-3">
          <label htmlFor="event-when" className="spec-label mb-2 block">
            When <span className="text-dim">/ backdate a management entry</span>
          </label>
          <input
            id="event-when"
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
            className="field"
          />
        </div>
      )}

      {/* Note composer — the primary, friendly action. */}
      <div className="border border-hair p-3">
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && note.trim()) {
              e.preventDefault();
              stageNote();
            }
          }}
          placeholder="What's happening with this trade?"
          className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
        />
        <button
          type="button"
          disabled={!note.trim()}
          onClick={stageNote}
          className="btn mt-3 min-h-11 w-full disabled:opacity-40"
        >
          Add note
        </button>
      </div>

      {/* Staged draft. */}
      {pending.length > 0 && (
        <div className="mt-3 border border-hair">
          <div className="flex items-center justify-between border-b border-hair px-3 py-2.5">
            <span className="spec-label-strong">Draft · {pending.length}</span>
            <button
              type="button"
              onClick={() => setPending([])}
              disabled={busy}
              className="spec-label transition-colors hover:text-ink disabled:opacity-40"
            >
              Clear
            </button>
          </div>
          <ul className="divide-y divide-hair">
            {pending.map((event) => {
              const meta = eventMeta(event.kind);
              const detail = draftDetail(event);
              return (
                <li
                  key={event.uid}
                  className="flex items-start justify-between gap-3 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`stamp ${toneClass(meta.tone)}`}>
                        {meta.short}
                      </span>
                      <span className="spec-label-strong">{meta.label}</span>
                    </div>
                    {detail && (
                      <div className="data mt-1 text-xs text-dim">{detail}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDraft(event.uid)}
                    disabled={busy}
                    aria-label={`Remove ${meta.label}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center text-dim transition-colors hover:text-loss disabled:opacity-40"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-hair p-3">
            <button
              type="button"
              onClick={() => void commit()}
              disabled={busy}
              className="btn btn-primary min-h-11 w-full disabled:opacity-40"
            >
              {busy
                ? "Saving…"
                : `Log ${pending.length} action${pending.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      )}

      {/* Action rows. */}
      <div className="mt-3 border-t border-hair">
        <ActionRow
          icon={
            beSettled ? (
              <Check className="h-4 w-4 text-gain" strokeWidth={2} />
            ) : (
              <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
            )
          }
          label={
            beAlready
              ? "Stop already at breakeven"
              : bePending
                ? "Breakeven staged"
                : "Move stop to breakeven"
          }
          expanded={false}
          disabled={beSettled}
          chevron={
            beSettled ? null : <Plus className="h-4 w-4" strokeWidth={1.5} />
          }
          onPress={() =>
            stage("sl_moved", { price: entry, fromPrice: currentStop })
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
            {!beSettled && (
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
            disabled={parsePositive(price) == null}
            onClick={() => {
              stage("sl_moved", {
                body: reason || null,
                price: parsePositive(price),
                fromPrice: currentStop,
              });
              resetRow();
            }}
            className="btn btn-primary min-h-11 w-full disabled:opacity-40"
          >
            Add stop move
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
            disabled={parsePositive(price) == null}
            onClick={() => {
              stage("tp_moved", {
                body: reason || null,
                price: parsePositive(price),
                fromPrice: currentTp,
              });
              resetRow();
            }}
            className="btn btn-primary min-h-11 w-full disabled:opacity-40"
          >
            Add target move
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
            disabled={parsePositive(size) == null}
            onClick={() => {
              stage("partial", {
                body: reason || null,
                price: parsePositive(price),
                size: parsePositive(size),
              });
              resetRow();
            }}
            className="btn btn-primary min-h-11 w-full disabled:opacity-40"
          >
            Add partial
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
                onClick={() => {
                  stage("emotion", { body: emotion });
                  setOpenRow(null);
                }}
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
