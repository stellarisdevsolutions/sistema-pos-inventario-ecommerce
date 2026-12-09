"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { getPublicStoreSettingsAction } from "@/app/admin/actions/store-settings";
import {
  DEFAULT_STORE_SETTINGS,
  type StoreSettings,
} from "@/lib/store-settings";

interface StoreSettingsContextValue {
  settings: StoreSettings;
  isLoaded: boolean;
  setSettings: (next: StoreSettings) => void;
  refreshSettings: () => Promise<void>;
}

const StoreSettingsContext = createContext<StoreSettingsContextValue>({
  settings: DEFAULT_STORE_SETTINGS,
  isLoaded: false,
  setSettings: () => {},
  refreshSettings: async () => {},
});

export function StoreSettingsProvider({
  children,
  initialSettings,
}: {
  children: ReactNode;
  initialSettings?: StoreSettings;
}) {
  const [prevInitial, setPrevInitial] = useState<StoreSettings | undefined>(
    initialSettings
  );
  const [settings, setSettings] = useState<StoreSettings>(
    initialSettings ?? DEFAULT_STORE_SETTINGS
  );
  const [isLoaded, setIsLoaded] = useState<boolean>(Boolean(initialSettings));

  if (initialSettings && initialSettings !== prevInitial) {
    setPrevInitial(initialSettings);
    setSettings(initialSettings);
    setIsLoaded(true);
  }

  const refreshSettings = useCallback(async () => {
    try {
      const next = await getPublicStoreSettingsAction();
      setSettings(next);
    } catch {
      // Mantener configuración previa o valores por defecto si falla la red
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getPublicStoreSettingsAction()
      .then((next) => {
        if (!cancelled) setSettings(next);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.palette = settings.themePalette;
  }, [settings.themePalette]);

  return (
    <StoreSettingsContext.Provider
      value={{ settings, isLoaded, setSettings, refreshSettings }}
    >
      <Suspense fallback={null}>
        <DynamicFaviconSync
          storeLogoUrl={settings.storeLogoUrl}
          adminLogoUrl={settings.adminLogoUrl}
        />
      </Suspense>
      {children}
    </StoreSettingsContext.Provider>
  );
}

function DynamicFaviconSync({
  storeLogoUrl,
  adminLogoUrl,
}: {
  storeLogoUrl: string;
  adminLogoUrl: string;
}) {
  const pathname = usePathname();

  useEffect(() => {
    const isPortal = pathname === "/portal" || pathname.startsWith("/portal/");
    const href = isPortal
      ? adminLogoUrl || "/brand-admin-logo.svg"
      : storeLogoUrl || "/icon.svg";

    const links = document.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"], link[rel="shortcut icon"]'
    );
    if (links.length === 0) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = href;
      document.head.appendChild(link);
      return;
    }
    links.forEach((link) => {
      if (link.getAttribute("href") !== href) {
        link.href = href;
      }
    });
  }, [pathname, storeLogoUrl, adminLogoUrl]);

  return null;
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext);
}
