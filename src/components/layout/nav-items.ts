import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Store,
  LucideIcon,
  BarChart3,
  ShieldCheck,
  Banknote,
  TrendingUp,
  Settings,
  PackageSearch,
} from "lucide-react";
import type { UserRole } from "@/lib/auth/session-edge";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  section: "reportes" | "general" | "seguimiento" | "operaciones" | "canales";
  allowedRoles: UserRole[];
}

export const navigationItems: NavItem[] = [
  {
    title: "Resumen",
    href: "/portal",
    icon: LayoutDashboard,
    section: "general",
    allowedRoles: ["admin", "manager"],
  },
  {
    title: "Punto de venta",
    href: "/portal/ventas",
    icon: ShoppingCart,
    section: "general",
    allowedRoles: ["admin", "manager", "cashier"],
  },
  {
    title: "Cajas",
    href: "/portal/cajas",
    icon: Banknote,
    section: "general",
    allowedRoles: ["admin", "manager", "cashier"],
  },
  {
    title: "Ventas del día",
    href: "/portal/reportes",
    icon: BarChart3,
    section: "reportes",
    allowedRoles: ["admin", "manager"],
  },
  {
    title: "Ventas y ganancias",
    href: "/portal/analitica",
    icon: TrendingUp,
    section: "reportes",
    allowedRoles: ["admin", "manager"],
  },
  {
    title: "Compras y devoluciones",
    href: "/portal/informe-compras",
    icon: PackageSearch,
    section: "reportes",
    allowedRoles: ["admin", "manager"],
  },
  {
    title: "Usuarios",
    href: "/portal/usuarios",
    icon: ShieldCheck,
    section: "seguimiento",
    allowedRoles: ["admin"],
  },
  {
    title: "Ajustes",
    href: "/portal/ajustes",
    icon: Settings,
    section: "seguimiento",
    allowedRoles: ["admin", "manager"],
  },
  {
    title: "Inventario",
    href: "/portal/inventario",
    icon: Package,
    section: "operaciones",
    allowedRoles: ["admin", "manager", "warehouse"],
  },
  {
    title: "Compras",
    href: "/portal/compras",
    icon: Truck,
    section: "operaciones",
    allowedRoles: ["admin", "manager", "warehouse"],
  },
  {
    title: "Proveedores",
    href: "/portal/proveedores",
    icon: Users,
    section: "operaciones",
    allowedRoles: ["admin", "manager", "warehouse"],
  },
  {
    title: "Tienda online",
    href: "/",
    icon: Store,
    section: "canales",
    allowedRoles: ["admin", "manager", "cashier", "warehouse"],
  },
];

export function isModuleActive(pathname: string, href: string) {
  return pathname === href || (href !== "/portal" && href !== "/" && pathname.startsWith(href + "/"));
}
