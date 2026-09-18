export function ReadoutItem({
  label,
  value,
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="spec-label">{label}</span>
      <span className={`data text-xs ${className}`}>{value}</span>
    </span>
  );
}

export default function Readout({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-4 border-t border-hair pt-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="spec-label-strong">{label}</span>
        {hint && (
          <span className="truncate font-data text-[10px] uppercase tracking-[0.12em] text-dim">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
