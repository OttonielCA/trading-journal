import type { TradeEvent } from "@/lib/db";
import { eventMeta, toneClass } from "@/lib/events";
import { formatPrice } from "@/components/analytics/format";
import { formatTradeDateTime } from "@/lib/dates";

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

/**
 * Vertical, append-only timeline of a trade's events: opened → management
 * actions and notes → closed. Server-rendered; timestamps use the viewer zone.
 */
export default function TradeEventTimeline({
  events,
  timeZone,
  emptyLabel = "No activity recorded.",
}: {
  events: TradeEvent[];
  timeZone?: string;
  emptyLabel?: string;
}) {
  if (events.length === 0) {
    return <p className="py-2 text-sm text-dim">{emptyLabel}</p>;
  }

  return (
    <ol>
      {events.map((event, i) => {
        const meta = eventMeta(event.kind);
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
                {event.created_at != null && (
                  <span className="data shrink-0 text-[11px] text-dim">
                    {formatTradeDateTime(event.created_at, timeZone)}
                  </span>
                )}
              </div>
              {event.body && (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">
                  {event.body}
                </p>
              )}
              <EventDetail event={event} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
