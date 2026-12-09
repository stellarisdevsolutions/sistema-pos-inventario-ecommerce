import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppToaster } from "@/components/layout/app-toaster";
import { CartProvider } from "@/context/cart-context";
import { StoreSettingsProvider } from "@/context/store-settings-context";
import { getCachedStoreSettings } from "@/lib/store-settings-server";
import "./globals.css";
import "./admin-theme.css";
import "./store-theme.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  return {
    title: `${settings.storeName} | ${settings.storeTagline}`,
    description: "Consulta los productos, precios y variantes publicados en nuestra tienda.",
    ...(settings.storeLogoUrl
      ? {
          icons: {
            icon: settings.storeLogoUrl,
            apple: settings.storeLogoUrl,
          },
        }
      : {}),
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialSettings = await getCachedStoreSettings();

  return (
    <html
      lang="es"
      data-palette={initialSettings.themePalette}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${plusJakartaSans.variable} h-full antialiased font-sans`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=window.location.pathname;var isPortal=p==="/portal"||p.startsWith("/portal/");var isDark=isPortal&&window.localStorage.getItem("admin_theme")==="dark";document.documentElement.classList.toggle("dark",isDark);document.documentElement.style.colorScheme=isDark?"dark":"light";}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <StoreSettingsProvider initialSettings={initialSettings}>
          <CartProvider>
            {children}
          </CartProvider>
        </StoreSettingsProvider>
        <AppToaster />
      </body>
    </html>
  );
}
