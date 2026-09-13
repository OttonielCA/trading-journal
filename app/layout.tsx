import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Inter, Inter_Tight, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { THEME_COOKIE } from "@/lib/theme";
import BottomNav from "@/components/BottomNav";
import AppToaster from "@/components/Toaster";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Trading Journal",
  description: "Minimal friction trade logging",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Journal",
  },
  icons: { apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#000000",
  interactiveWidget: "resizes-content",
};

const themeBoot = `(function(){try{var t=localStorage.getItem("tj-theme");var p=t==="paper";var r=document.documentElement;if(p){r.setAttribute("data-theme","paper");r.classList.remove("dark");r.style.colorScheme="light";}else{r.removeAttribute("data-theme");r.classList.add("dark");r.style.colorScheme="dark";}if(t){document.cookie="tj-theme="+t+";path=/;max-age=31536000;samesite=lax";}try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone;if(z){document.cookie="tj-tz="+encodeURIComponent(z)+";path=/;max-age=31536000;samesite=lax";}}catch(e){}var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute("content",p?"#edeae0":"#000000");}}catch(e){}})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const isPaper = cookieStore.get(THEME_COOKIE)?.value === "paper";

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-theme={isPaper ? "paper" : undefined}
      style={{ colorScheme: isPaper ? "light" : "dark" }}
      className={`${isPaper ? "" : "dark"} ${inter.variable} ${interTight.variable} ${plexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="grain">
        {children}
        <BottomNav />
        <AppToaster />
      </body>
    </html>
  );
}
