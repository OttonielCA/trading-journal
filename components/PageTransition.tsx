import { ViewTransition } from "react";

/**
 * Crossfades + lifts a route's content in when it mounts, and fades it out on
 * the way to the next page. App Router navigations are React transitions, so
 * the animations fire automatically.
 *
 * This must wrap the content *inside* each page, not the layout: layouts
 * persist across navigations, so their enter/exit would never fire.
 */
export default function PageTransition({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className={className}>{children}</div>
    </ViewTransition>
  );
}
