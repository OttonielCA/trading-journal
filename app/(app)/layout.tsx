import BottomNav from "@/components/BottomNav";
import AppToaster from "@/components/Toaster";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import SessionKeeper from "@/components/SessionKeeper";
import PageHeader from "@/components/PageHeader";

/**
 * Authenticated app shell. It lives in a route group rather than the root
 * layout so the auth pages (`/login`, `/signup`) never download the header,
 * dock, drawers, toasts, or the Supabase browser SDK.
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader />
      <main className="flex-1">{children}</main>
      <PwaInstallPrompt />
      <BottomNav />
      <AppToaster />
      <ServiceWorkerRegister />
      <SessionKeeper />
    </div>
  );
}
