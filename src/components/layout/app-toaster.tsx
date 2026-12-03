"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "sonner";

const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

function subscribeMobileToast(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getMobileToastSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

function getMobileToastServerSnapshot() {
  return false;
}

export function AppToaster() {
  const isMobile = useSyncExternalStore(
    subscribeMobileToast,
    getMobileToastSnapshot,
    getMobileToastServerSnapshot,
  );

  return (
    <Toaster
      position={isMobile ? "top-center" : "bottom-right"}
      mobileOffset={{
        top: "calc(env(safe-area-inset-top) + 12px)",
        left: 16,
        right: 16,
      }}
      swipeDirections={isMobile ? ["top", "right", "left"] : ["bottom", "right"]}
      expand={false}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "group rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-xl text-slate-900 dark:text-white font-sans px-4 py-3 gap-3 select-none",
          title:
            "text-sm font-bold text-slate-900 dark:text-white leading-snug",
          description:
            "text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed",
          actionButton:
            "bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid rounded-xl text-xs font-bold px-3 py-1.5 shadow-xs",
          cancelButton:
            "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-medium px-3 py-1.5",
          closeButton:
            "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white",
          success:
            "!border-emerald-500/30 !bg-emerald-50/95 dark:!bg-emerald-950/70 dark:!border-emerald-800/60 !text-emerald-950 dark:!text-emerald-100 [&_[data-title]]:!text-emerald-900 dark:[&_[data-title]]:!text-emerald-200 [&_[data-description]]:!text-emerald-700 dark:[&_[data-description]]:!text-emerald-300",
          error:
            "!border-rose-500/30 !bg-rose-50/95 dark:!bg-rose-950/70 dark:!border-rose-800/60 !text-rose-950 dark:!text-rose-100 [&_[data-title]]:!text-rose-900 dark:[&_[data-title]]:!text-rose-200 [&_[data-description]]:!text-rose-700 dark:[&_[data-description]]:!text-rose-300",
          info:
            "!border-admin-brand/30 !bg-admin-brand-light !text-admin-text [&_[data-title]]:!text-admin-brand-text [&_[data-description]]:!text-admin-secondary",
          warning:
            "!border-amber-500/30 !bg-amber-50/95 dark:!bg-amber-950/70 dark:!border-amber-800/60 !text-amber-950 dark:!text-amber-100 [&_[data-title]]:!text-amber-900 dark:[&_[data-title]]:!text-amber-200 [&_[data-description]]:!text-amber-700 dark:[&_[data-description]]:!text-amber-300",
        },
      }}
    />
  );
}
