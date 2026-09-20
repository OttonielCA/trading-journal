import type { CSSProperties } from "react";

/**
 * The chrt brand wordmark: `chrt` in Instrument Serif between two hairline
 * square brackets that rise above cap height. Brackets are drawn (not glyphs)
 * and sized in `em`, so the lockup scales with whatever font-size the caller
 * sets via `className`.
 *
 * Text stays real text for screen readers and SEO; the brackets are aria-hidden.
 */
const HEIGHT = "0.95em";
const WIDTH = "0.3em";
const STROKE = "max(1px, 0.03em)";
const GAP = "0.03em";

function Bracket({
  side,
  height,
  width,
  stroke,
}: {
  side: "left" | "right";
  height: string;
  width: string;
  stroke: string;
}) {
  const color = "var(--dim)";
  const style: CSSProperties = {
    display: "inline-block",
    flex: "none",
    boxSizing: "border-box",
    height,
    width,
    borderTop: `${stroke} solid ${color}`,
    borderBottom: `${stroke} solid ${color}`,
    ...(side === "left"
      ? { borderLeft: `${stroke} solid ${color}` }
      : { borderRight: `${stroke} solid ${color}` }),
  };
  return <span aria-hidden style={style} />;
}

export default function Wordmark({
  className = "",
  height = HEIGHT,
  width = WIDTH,
  stroke = STROKE,
}: {
  className?: string;
  height?: string;
  width?: string;
  stroke?: string;
}) {
  return (
    <span className={`wordmark inline-flex items-center ${className}`}>
      <Bracket side="left" height={height} width={width} stroke={stroke} />
      <span style={{ padding: `0 ${GAP}` }}>chrt</span>
      <Bracket side="right" height={height} width={width} stroke={stroke} />
    </span>
  );
}
