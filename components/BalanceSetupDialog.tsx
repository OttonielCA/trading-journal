"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  completeBalanceSetup,
  dismissBalanceSetup,
} from "@/app/profile-actions";
import { SIZING_BALANCE_OPTIONS } from "@/lib/options";
import type { SizingBalance } from "@/lib/profile";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * One-time account setup for users who onboarded before balances were split
 * into original + current. Shown from the `(app)` layout while
 * `balance_setup_completed_at` is null. Saving re-anchors the current balance;
 * "Later" (or dismissing) just marks it seen, so it never nags twice. Either
 * way, everything stays editable from Settings.
 */
export default function BalanceSetupDialog({
  startingBalance,
  currentBalance,
  baseCurrency,
  sizingBalance,
}: {
  startingBalance: number;
  currentBalance: number;
  baseCurrency: string;
  sizingBalance: SizingBalance;
}) {
  const isMobile = useIsMobile();
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [starting, setStarting] = useState(String(startingBalance));
  const [current, setCurrent] = useState(String(currentBalance));
  const [sizing, setSizing] = useState<SizingBalance>(sizingBalance);
  const [saving, startSave] = useTransition();
  const [dismissing, startDismiss] = useTransition();
  const handled = useRef(false);

  function finish() {
    if (handled.current) return;
    handled.current = true;
    setOpen(false);
    router.refresh();
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const formData = new FormData();
    formData.set("base_currency", baseCurrency);
    formData.set("starting_balance", starting);
    formData.set("current_balance", current);
    formData.set("sizing_balance", sizing);
    startSave(async () => {
      const result = await completeBalanceSetup(formData);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Balance saved");
      finish();
    });
  }

  function later() {
    startDismiss(async () => {
      await dismissBalanceSetup();
      finish();
    });
  }

  function goSettings() {
    startDismiss(async () => {
      await dismissBalanceSetup();
      handled.current = true;
      setOpen(false);
      router.push("/settings");
    });
  }

  if (!open) return null;

  const body = (
    <form onSubmit={save} className="space-y-5">
      <div>
        <span className="spec-label mb-2 block">Base currency</span>
        <p className="data text-sm text-ink">{baseCurrency}</p>
      </div>

      <div>
        <label htmlFor="balance-starting" className="spec-label mb-2 block">
          Original balance
        </label>
        <input
          id="balance-starting"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          required
          value={starting}
          onChange={(e) => setStarting(e.target.value)}
          placeholder="100000"
          className="field"
        />
      </div>

      <div>
        <label htmlFor="balance-current" className="spec-label mb-2 block">
          Current balance
        </label>
        <input
          id="balance-current"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          required
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          placeholder="98000"
          className="field"
        />
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          What your account is worth right now. Trades you log from here adjust
          it automatically.
        </p>
      </div>

      <div>
        <span className="spec-label mb-2 block">Size positions from</span>
        <div className="grid grid-cols-2 border border-hair">
          {SIZING_BALANCE_OPTIONS.map((option, index) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSizing(option.value as SizingBalance)}
              data-active={sizing === option.value}
              className={`min-h-11 font-data text-xs uppercase tracking-[0.14em] text-dim transition-colors data-[active=true]:bg-ink data-[active=true]:font-semibold data-[active=true]:text-page ${
                index > 0 ? "border-l border-hair" : ""
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-dim">
        You can change your balances, currency, and sizing anytime in{" "}
        <button
          type="button"
          onClick={goSettings}
          className="text-ink underline underline-offset-4"
        >
          Settings
        </button>
        .
      </p>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary min-h-12 flex-1 disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save balance"}
        </button>
        <button
          type="button"
          onClick={later}
          disabled={dismissing}
          className="btn min-h-12 flex-1 disabled:opacity-40"
        >
          Later
        </button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={(next) => !next && later()}>
        <DrawerContent className="border-t border-hair bg-panel text-ink">
          <DrawerHeader className="border-b border-hair px-5 py-4 text-left">
            <span className="spec-label-strong">Account</span>
            <DrawerTitle className="display-md mt-1 text-lg text-ink">
              Confirm your balance
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              Set your original and current account balance
            </DrawerDescription>
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && later()}>
      <DialogContent className="max-w-lg gap-0 border border-hair bg-panel p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-hair px-5 py-4 text-left">
          <span className="spec-label-strong">Account</span>
          <DialogTitle className="display-md mt-1 text-lg text-ink">
            Confirm your balance
          </DialogTitle>
          <DialogDescription className="sr-only">
            Set your original and current account balance
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-5">{body}</div>
      </DialogContent>
    </Dialog>
  );
}
