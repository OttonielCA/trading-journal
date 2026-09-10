import Link from "next/link";
import { signOut } from "@/app/login/actions";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  metadata?: string;
  backLink?: { href: string; label: string };
}

export default function PageHeader({
  title,
  subtitle,
  metadata,
  backLink,
}: PageHeaderProps) {
  return (
    <header className="mb-8 border-b border-white/20 pb-6 sm:mb-12 sm:pb-8">
      {backLink && (
        <Link
          href={backLink.href}
          className="-ml-2 mb-3 inline-flex items-center gap-2 px-2 py-1.5 text-sm text-white/60 transition-colors hover:text-white active:text-white"
        >
          <span aria-hidden>←</span> {backLink.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
          [{title}]
        </h1>
        {metadata && (
          <div className="pt-1 text-right text-[10px] uppercase tracking-wider text-white/60 sm:text-xs">
            {metadata}
          </div>
        )}
      </div>
      {subtitle && (
        <p className="mt-2 text-sm text-white/60 sm:mt-3">{subtitle}</p>
      )}
      <form action={signOut} className="mt-2">
        <button
          type="submit"
          className="text-[10px] uppercase tracking-wider text-white/40 transition-colors hover:text-white active:text-white sm:text-xs"
        >
          Sign out
        </button>
      </form>
    </header>
  );
}
