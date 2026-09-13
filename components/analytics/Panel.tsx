import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";

export default function Panel({
  title,
  meta,
  children,
  className = "",
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={`reg-marks gap-0 overflow-visible border border-hair bg-panel py-0 ring-0 ${className}`}
    >
      <CardHeader className="mb-0 flex flex-col gap-1 border-b border-hair px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <CardTitle className="spec-label-strong">{title}</CardTitle>
        {meta && (
          <span className="spec-label whitespace-nowrap">{meta}</span>
        )}
      </CardHeader>
      <CardContent className="px-5 py-5 sm:px-6 sm:py-6">
        {children}
      </CardContent>
    </Card>
  );
}
