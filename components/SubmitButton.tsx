"use client";

import { useFormStatus } from "react-dom";
import Spinner from "./Spinner";

export default function SubmitButton({
  children,
  pendingText,
  className = "btn btn-primary min-h-12 w-full",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`${className} disabled:opacity-70`}
    >
      {pending ? (
        <span className="inline-flex items-center justify-center gap-2">
          <Spinner />
          <span>{pendingText ?? children}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
