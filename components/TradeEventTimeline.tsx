"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { TradeEvent, TradeEventKind } from "@/lib/db";
import { eventMeta, toneClass } from "@/lib/events";
import { formatPrice } from "@/components/analytics/format";
import {
  formatTradeDateTime,
  fromLocalDatetimeInput,
  toLocalDatetimeInput,
} from "@/lib/dates";
import { removeTradeEvent, updateTradeEvent } from "@/app/actions";

/** Kinds the editor may rewrite — mirrors the server-side allow-list. */
const EDITABLE_EVENT_KINDS: TradeEventKind[] = [
  "note",
  "emotion",
  "thesis",
  "sl_moved",
  "tp_moved",
  "partial",
  "size_changed",
];

function isEditable(kind: TradeEventKind): boolean {
  return EDITABLE_EVENT_KINDS.includes(kind);
}

function parsePositive(value: string): number | null {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function tidy(n: number | null | undefined): string {
  return n != null ? String(parseFloat(n.toFixed(6))) : "";
}

function hasBodyField(kind: TradeEventKind): boolean {
  return kind === "note" || kind === "emotion" || kind === "thesis";
}

function hasPriceFields(kind: TradeEventKind): boolean {
  return kind === "sl_moved" || kind === "tp_moved";
}

function hasSizeField(kind: TradeEventKind): boolean {
  return kind === "partial" || kind === "size_changed";
}

function EventDetail({ event }: { event: TradeEvent }) {
  const parts: string[] = [];

  if (
    (event.kind === "sl_moved" || event.kind === "tp_moved") &&
    event.from_price != null &&
    event.price != null
  ) {
    parts.push(
      `$${formatPrice(event.from_price)} → $${formatPrice(event.price)}`
    );
  } else if (event.price != null) {
    parts.push(`$${formatPrice(event.price)}`);
  }

  if (event.size != null) parts.push(`${event.size} lot`);

  if (parts.length === 0) return null;
  return <div className="data mt-1 text-xs text-dim">{parts.join(" · ")}</div>;
}

function EventEditForm({
  event,
  onDone,
}: {
  event: TradeEvent;
  onDone: () => void;
}) {
  const router = useRouter();
  const [body, setBody] = useState(event.body ?? "");
  const [price, setPrice] = useState(tidy(event.price));
  const [fromPrice, setFromPrice] = useState(tidy(event.from_price));
  const [size, setSize] = useState(tidy(event.size));
  const [when, setWhen] = useState(
    event.created_at != null ? toLocalDatetimeInput(event.created_at) : ""
  );
  const [busy, setBusy] = useState(false);

  async function save() {
    if (event.id == null || busy) return;
    setBusy(true);
    try {
      const res = await updateTradeEvent({
        eventId: event.id,
        body: body || null,
        price: parsePositive(price),
        fromPrice: parsePositive(fromPrice),
        size: parsePositive(size),
        createdAt: fromLocalDatetimeInput(when),
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not save event");
        return;
      }
      toast.success("Entry updated");
      onDone();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const showBody = hasBodyField(event.kind);
  const showPrice = hasPriceFields(event.kind);
  const showSize = hasSizeField(event.kind);
  const showReason = !showBody;

  return (
    <div className="mt-3 space-y-3 border border-hair p-3">
      <label className="block">
        <span className="spec-label mb-1.5 block">When</span>
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          className="field"
        />
      </label>

      {showBody && (
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What's happening with this trade?"
          className="field h-auto resize-none py-3 font-sans leading-relaxed sm:text-sm"
          autoFocus
        />
      )}

      {showPrice && (
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="spec-label mb-1.5 block">From</span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              value={fromPrice}
              onChange={(e) => setFromPrice(e.target.value)}
              placeholder="0.00"
              className="field"
            />
          </label>
          <label className="block">
            <span className="spec-label mb-1.5 block">To</span>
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
          </label>
        </div>
      )}

      {showSize && (
        <label className="block">
          <span className="spec-label mb-1.5 block">Size (lots)</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="0.00"
            autoFocus
            className="field"
          />
        </label>
      )}

      {showReason && (
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Reason (optional)"
          className="field sm:text-sm"
        />
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="btn btn-primary min-h-10 flex-1 disabled:opacity-40"
        >
          <Check className="h-4 w-4" strokeWidth={1.5} />
          {busy ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={busy}
          className="btn min-h-10 flex-1 disabled:opacity-40"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
          Cancel
        </button>
      </div>
    </div>
  );
}

/**
 * Vertical timeline of a trade's events: opened → management actions and notes
 * → closed. Read-only by default; when `editable`, each user-authored entry can
 * be rewritten or removed (the management editor on the trade edit page).
 */
export default function TradeEventTimeline({
  events,
  timeZone,
  emptyLabel = "No activity recorded.",
  editable = false,
}: {
  events: TradeEvent[];
  timeZone?: string;
  emptyLabel?: string;
  editable?: boolean;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function remove(event: TradeEvent) {
    if (event.id == null || deletingId != null) return;
    setDeletingId(event.id);
    try {
      await removeTradeEvent(event.id);
      toast.success("Entry removed");
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  if (events.length === 0) {
    return <p className="py-2 text-sm text-dim">{emptyLabel}</p>;
  }

  return (
    <ol>
      {events.map((event, i) => {
        const meta = eventMeta(event.kind);
        const canEdit = editable && event.id != null && isEditable(event.kind);
        const editing = editingId != null && editingId === event.id;
        return (
          <li
            key={event.id ?? i}
            className="flex gap-3 border-b border-hair py-3 last:border-b-0"
          >
            <span className={`stamp h-fit shrink-0 ${toneClass(meta.tone)}`}>
              {meta.short}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="spec-label-strong">{meta.label}</span>
                <div className="flex shrink-0 items-center gap-2">
                  {event.created_at != null && (
                    <span className="data text-[11px] text-dim">
                      {formatTradeDateTime(event.created_at, timeZone)}
                    </span>
                  )}
                  {canEdit && !editing && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingId(event.id!)}
                        aria-label={`Edit ${meta.label}`}
                        className="flex h-7 w-7 items-center justify-center text-dim transition-colors hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(event)}
                        disabled={deletingId === event.id}
                        aria-label={`Delete ${meta.label}`}
                        className="flex h-7 w-7 items-center justify-center text-dim transition-colors hover:text-loss disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              {event.body && (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">
                  {event.body}
                </p>
              )}
              <EventDetail event={event} />
              {editing && (
                <EventEditForm event={event} onDone={() => setEditingId(null)} />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
