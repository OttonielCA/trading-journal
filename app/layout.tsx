import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Geist_Mono } from "next/font/google";
import "./globals.css";
import { THEME_COOKIE } from "@/lib/theme";
import BottomNav from "@/components/BottomNav";
import AppToaster from "@/components/Toaster";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import SessionKeeper from "@/components/SessionKeeper";
import PageHeader from "@/components/PageHeader";

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "chrt",
  description: "Minimal friction trade logging",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "chrt",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#1e1e1e",
  interactiveWidget: "resizes-content",
};

const themeBoot = `(function(){try{var m=localStorage.getItem("chrt-theme")||"system";if(m==="paper")m="light";var l=m==="light"||(m==="system"&&window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches);var r=document.documentElement;if(l){r.setAttribute("data-theme","paper");r.classList.remove("dark");r.style.colorScheme="light";}else{r.removeAttribute("data-theme");r.classList.add("dark");r.style.colorScheme="dark";}document.cookie="chrt-theme="+m+";path=/;max-age=31536000;samesite=lax";var t=document.querySelector('meta[name="theme-color"]');if(t){t.setAttribute("content",l?"#e8e8e8":"#1e1e1e");}}catch(e){}try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z){document.cookie="chrt-tz="+encodeURIComponent(z)+";path=/;max-age=31536000;samesite=lax";}}catch(e){}try{var sa=window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches;if(sa||navigator.standalone===true){document.documentElement.setAttribute("data-standalone","");}}catch(e){}})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const isLight = cookieStore.get(THEME_COOKIE)?.value === "light";

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-theme={isLight ? "paper" : undefined}
      style={{ colorScheme: isLight ? "light" : "dark" }}
      className={`${isLight ? "" : "dark"} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="grain flex min-h-dvh flex-col">
        <PageHeader />
        <main className="flex-1">{children}</main>
        <PwaInstallPrompt />
        <BottomNav />
        <AppToaster />
        <ServiceWorkerRegister />
        <SessionKeeper />
      </body>
    </html>
  );
}
