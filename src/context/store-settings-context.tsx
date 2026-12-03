"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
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

  return (
    <StoreSettingsContext.Provider
      value={{ settings, isLoaded, setSettings, refreshSettings }}
    >
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext);
}
