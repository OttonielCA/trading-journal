import type { ManagementFlags, TradeEventKind } from "./db";

/**
 * Presentation + behavior metadata for trade events, shared by the management
 * composer, the timeline and analytics. Pure data — safe on client and server.
 */

export interface EventKindMeta {
  label: string;
  /** Compact stamp text shown on the timeline. */
  short: string;
  /** Plain-language label for the management composer rows. */
  composerLabel?: string;
  /** Tint token name used for the timeline stamp. */
  tone: "ink" | "dim" | "gain" | "loss";
  /** Composer requires a price for this action. */
  requiresPrice?: boolean;
  /** Composer requires a size for this action. */
  requiresSize?: boolean;
  /** A user-initiated management action (vs. an auto/lifecycle marker). */
  management?: boolean;
}

export const EVENT_KINDS: Record<TradeEventKind, EventKindMeta> = {
  planned: { label: "Planned", short: "PLAN", tone: "dim" },
  opened: { label: "Opened", short: "OPEN", tone: "dim" },
  note: { label: "Note", short: "NOTE", composerLabel: "Add a note", tone: "ink" },
  sl_moved: {
    label: "Stop moved",
    short: "SL",
    composerLabel: "Move stop",
    tone: "loss",
    requiresPrice: true,
    management: true,
  },
  tp_moved: {
    label: "Target moved",
    short: "TP",
    composerLabel: "Move target",
    tone: "gain",
    requiresPrice: true,
    management: true,
  },
  partial: {
    label: "Partial close",
    short: "PART",
    composerLabel: "Take partial profits",
    tone: "gain",
    requiresSize: true,
    management: true,
  },
  size_changed: {
    label: "Size changed",
    short: "SIZE",
    composerLabel: "Change size",
    tone: "dim",
    requiresSize: true,
    management: true,
  },
  emotion: {
    label: "Emotion",
    short: "EMOTION",
    composerLabel: "How am I feeling?",
    tone: "dim",
    management: true,
  },
  thesis: { label: "Thesis", short: "THESIS", tone: "ink", management: true },
  closed: { label: "Closed", short: "CLOSE", tone: "dim" },
  not_entered: { label: "No entry", short: "NO FILL", tone: "dim" },
};

export function eventMeta(kind: TradeEventKind): EventKindMeta {
  return EVENT_KINDS[kind] ?? { label: kind, short: kind.toUpperCase(), tone: "dim" };
}

export function toneClass(tone: EventKindMeta["tone"]): string {
  return tone === "gain"
    ? "text-gain"
    : tone === "loss"
      ? "text-loss"
      : tone === "dim"
        ? "text-dim"
        : "text-ink";
}

export type ManagementStyle = "none" | "moved_be" | "trailed" | "partial";

export const MANAGEMENT_STYLES: { value: ManagementStyle; label: string }[] = [
  { value: "none", label: "No management" },
  { value: "moved_be", label: "SL → BE" },
  { value: "trailed", label: "Trailed stop" },
  { value: "partial", label: "Partial taken" },
];

/**
 * Collapse a trade's management flags to a single style. Precedence favors the
 * most active management (partial > trailed > breakeven > none).
 */
export function managementStyle(flags: ManagementFlags): ManagementStyle {
  if (flags.partial) return "partial";
  if (flags.trailed) return "trailed";
  if (flags.moved_be) return "moved_be";
  return "none";
}

export function managementStyleLabel(style: ManagementStyle): string {
  return MANAGEMENT_STYLES.find((s) => s.value === style)?.label ?? "No management";
}
