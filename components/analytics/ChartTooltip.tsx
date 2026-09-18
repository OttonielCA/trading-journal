export default function ChartTooltip({
  x,
  y,
  children,
}: {
  x: number;
  y: number;
  children: React.ReactNode;
}) {
  const left = Math.min(86, Math.max(14, x));
  const top = Math.max(0, y);
  return (
    <div
      className="pointer-events-none absolute z-30"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        transform: "translate(-50%, calc(-100% - 12px))",
      }}
    >
      <div className="w-max max-w-64 border border-hair-strong bg-ink px-2.5 py-2 font-data text-[10px] leading-relaxed tracking-wide text-page shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        {children}
      </div>
    </div>
  );
}
