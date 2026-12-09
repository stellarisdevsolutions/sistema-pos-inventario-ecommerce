"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useAuth } from "@/context/auth-context";
import { useStoreSettings } from "@/context/store-settings-context";
import { isModuleActive, navigationItems } from "./nav-items";

const sections = [
  { id: "general", label: "Operación diaria" },
  { id: "operaciones", label: "Abastecimiento" },
  { id: "reportes", label: "Reportes" },
  { id: "seguimiento", label: "Administración" },
] as const;

export function Sidebar({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const storeName = settings.storeName;
  const allowed = user ? navigationItems.filter((item) => item.allowedRoles.includes(user.role)) : [];
  const store = allowed.find((item) => item.section === "canales");
  const home = allowed[0]?.href ?? "/portal";

  return (
    <aside className={collapsed ? "admin-rail no-scrollbar" : "admin-rail"} data-collapsed={collapsed}>
      <Link className="admin-rail-brand" href={home} onClick={onNavigate} aria-label={`Inicio de ${storeName}`}>
        <span
          className={`admin-rail-mark overflow-hidden ${settings.adminLogoUrl ? "bg-white p-0.5" : ""}`}
          style={settings.adminLogoUrl ? { background: "#ffffff" } : undefined}
        >
          <BrandLogo variant="admin" logoUrl={settings.adminLogoUrl} alt={storeName} />
        </span>
        <span className="admin-rail-text truncate text-[15px] font-semibold tracking-tight" aria-hidden={collapsed || undefined}>
          {storeName}
        </span>
      </Link>
      <nav aria-label="Módulos del panel">
        {sections.map(({ id, label }) => {
          const items = allowed.filter((item) => item.section === id);
          if (!items.length) return null;
          return (
            <div key={id} className="admin-rail-group">
              <p className="admin-rail-label" aria-hidden={collapsed || undefined}>{label}</p>
              {items.map(({ href, title, icon: Icon }) => (
                <Link key={href} href={href} aria-current={isModuleActive(pathname, href) ? "page" : undefined}
                  aria-label={title} title={collapsed ? title : undefined} onClick={onNavigate} className="admin-rail-link">
                  <Icon size={16} className="shrink-0" aria-hidden />
                  <span className="admin-rail-text truncate" aria-hidden={collapsed || undefined}>{title}</span>
                </Link>
              ))}
            </div>
          );
        })}
      </nav>
      {store && (
        <div className="admin-rail-store">
          <Link href={store.href} target="_blank" rel="noopener noreferrer" className="admin-rail-link" aria-label="Ver tienda en otra pestaña" title={collapsed ? "Ver tienda" : undefined}>
            <store.icon size={16} className="shrink-0" aria-hidden />
            <span className="admin-rail-text flex min-w-0 flex-1 items-center" aria-hidden={collapsed || undefined}>
              <span className="truncate">Ver tienda</span>
              {!settings.enableStorefront && (
                <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-medium">
                  Pausada
                </span>
              )}
              <ArrowUpRight size={14} className="ml-auto shrink-0" aria-hidden />
            </span>
          </Link>
        </div>
      )}
    </aside>
  );
}
