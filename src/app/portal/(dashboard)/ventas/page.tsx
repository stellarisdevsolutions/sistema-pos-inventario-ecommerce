"use client";

import { MetricCard } from "@/components/admin/metric-card";
import { ProductThumbnail } from "@/components/admin/product-thumbnail";
import { SearchableCategorySelect } from "@/components/admin/searchable-category-select";

import { saleFormSchema, type SaleFormInput } from "@/lib/validations/sale";
import { refundUnitAmounts } from "@/lib/refund-amount";
import { useStoreSettings } from "@/context/store-settings-context";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import VentasLoading from "./loading";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Receipt,
  Printer,
  Clock,
  ArrowRight,
  Package,
  X,
  RefreshCw,
  AlertTriangle,
  Ban,
  Wallet,
  QrCode,
  CreditCard,
  Tag,
  Lock,
  ShieldCheck,
  RotateCcw,
  KeyRound,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CURRENCY_SYMBOL, formatCurrency } from "@/lib/currency";
import { PaginationBar } from "@/components/ui/pagination-bar";
import {
  getPosCatalogAction,
  getPosContextAction,
  createSaleAction,
  getSalesHistoryAction,
  cancelSaleAction,
  refundSaleItemsAction,
  type PosProductItem,
  type SaleTicketItem,
  type SaleHistoryItem,
  type SalesKpiSummary,
  type PosShiftItem,
  type RefundReceiptData,
} from "@/app/admin/actions/sales";

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrador",
  manager: "Supervisor",
  cashier: "Cajero",
  warehouse: "Almacén",
};

interface CartItem {
  id: number;
  name: string;
  sku: string;
  barcode: string;
  price: number;
  quantity: number;
  maxStock: number;
  image: string | null;
}

type PendingCheckout = { payload: SaleFormInput; cart: CartItem[]; registerName?: string; shiftNumber?: string };
const checkoutStorageKey = (operatorId: number) => `pos-pending-checkout:${operatorId}`;

function readPendingCheckout(operatorId: number): PendingCheckout | null {
  const key = checkoutStorageKey(operatorId);
  const saved = localStorage.getItem(key);
  if (!saved) return null;
  try {
    const record = JSON.parse(saved) as PendingCheckout;
    const result = saleFormSchema.safeParse(record.payload);
    if (!result.success || !result.data.checkoutRequestId || result.data.userId !== operatorId || !Array.isArray(record.cart)) {
      localStorage.removeItem(key);
      return null;
    }
    return { ...record, payload: result.data };
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

interface MergeCartResult {
  nextCart: CartItem[];
  removedNames: string[];
  adjustedNames: string[];
  changed: boolean;
}

function toCents(value: number): number {
  return Math.round(value * 100);
}

function mergeCartWithCatalog(prev: CartItem[], nextCatalog: PosProductItem[]): MergeCartResult {
  if (prev.length === 0) {
    return { nextCart: prev, removedNames: [], adjustedNames: [], changed: false };
  }
  const byId = new Map(nextCatalog.map((item) => [item.id, item]));
  const removedNames: string[] = [];
  const adjustedNames: string[] = [];
  let changed = false;
  const nextCart = prev.flatMap((line) => {
    const fresh = byId.get(line.id);
    if (!fresh || fresh.stock <= 0) {
      removedNames.push(line.name);
      changed = true;
      return [];
    }
    const nextQty = Math.min(line.quantity, fresh.stock);
    if (nextQty < line.quantity) {
      adjustedNames.push(`${fresh.name} (${nextQty} u.)`);
      changed = true;
    }
    if (
      fresh.name !== line.name ||
      fresh.price !== line.price ||
      fresh.stock !== line.maxStock ||
      fresh.image !== line.image ||
      nextQty !== line.quantity
    ) {
      changed = true;
    }
    return [{
      ...line,
      name: fresh.name,
      price: fresh.price,
      maxStock: fresh.stock,
      quantity: nextQty,
      image: fresh.image,
    }];
  });
  return { nextCart, removedNames, adjustedNames, changed };
}

export default function VentasPage() {
  const { settings } = useStoreSettings();

  // Pestaña activa: POS / Historial
  const [activeTab, setActiveTab] = useState<"pos" | "history">("pos");

  const [currentOperator, setCurrentOperator] = useState<Awaited<ReturnType<typeof getPosContextAction>>["currentOperator"]>(null);
  const [activeShift, setActiveShift] = useState<PosShiftItem | null>(null);
  const activeShiftIdRef = useRef<number | null>(null);
  useEffect(() => {
    activeShiftIdRef.current = activeShift?.id ?? null;
  }, [activeShift]);
  const [shiftPendingReview, setShiftPendingReview] = useState(false);
  const [shiftRecountRequired, setShiftRecountRequired] = useState(false);
  const [shiftRecountReason, setShiftRecountReason] = useState<string | null>(null);
  const [administrativeSelected, setAdministrativeSelected] = useState(false);
  const [loadingContext, setLoadingContext] = useState(true);
  const [contextError, setContextError] = useState("");
  const canCreateAdministrativeSale = !shiftPendingReview && !shiftRecountRequired &&
    (currentOperator?.role === "admin" || currentOperator?.role === "manager");
  const isAdministrativeSale = administrativeSelected && canCreateAdministrativeSale && !activeShift;
  const canSell = !contextError && (!!activeShift || isAdministrativeSale);

  const [catalog, setCatalog] = useState<PosProductItem[]>([]);
  const [categories, setCategories] = useState<string[]>(["Todas"]);
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [isRefreshingCatalog, setIsRefreshingCatalog] = useState(false);
  const [hasLoadedCatalog, setHasLoadedCatalog] = useState(false);
  const [catalogPage, setCatalogPage] = useState(1);
  const CATALOG_PAGE_SIZE = 18;
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [variantAttrFilters, setVariantAttrFilters] = useState<Record<string, string>>({});
  const [catalogRevision, setCatalogRevision] = useState(0);
  const syncingCatalogRef = useRef(false);

  // Estado del Carrito y Venta actual
  const [cart, setCart] = useState<CartItem[]>([]);
  const cartRef = useRef<CartItem[]>([]);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  const applyFreshCatalogToCart = useCallback((nextCatalog: PosProductItem[]) => {
    const merged = mergeCartWithCatalog(cartRef.current, nextCatalog);
    if (!merged.changed) return;
    cartRef.current = merged.nextCart;
    setCart(merged.nextCart);
    if (merged.removedNames.length > 0 || merged.adjustedNames.length > 0) {
      const parts: string[] = [];
      if (merged.removedNames.length > 0) {
        parts.push(`Sin stock: ${merged.removedNames.join(", ")}`);
      }
      if (merged.adjustedNames.length > 0) {
        parts.push(`Ajustados: ${merged.adjustedNames.join(", ")}`);
      }
      toast.warning(`Carrito actualizado por stock: ${parts.join(" · ")}`);
    }
  }, []);
  const [customerName, setCustomerName] = useState("Público General");
  const [customerTaxId, setCustomerTaxId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "transfer" | "other">("cash");
  const [cashGivenInput, setCashGivenInput] = useState<string>("");
  const [discountInput, setDiscountInput] = useState<string>("0");
  const [notes, setNotes] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingCheckout = useRef(false);
  const [pendingCheckout, setPendingCheckout] = useState<PendingCheckout | null>(null);

  // Modal de Comprobante / Ticket recién emitido
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [lastTicket, setLastTicket] = useState<{
    saleId: number;
    saleNumber: string;
    customerName: string;
    customerTaxId?: string;
    totalAmount: number;
    subtotal: number;
    discountAmount: number;
    paymentMethod: string;
    cashGiven: number | null;
    changeGiven: number | null;
    createdAt: string;
    items: SaleTicketItem[];
    cashRegisterName?: string | null;
    shiftNumber?: string | null;
    cashierName?: string;
    isAdministrativeSale?: boolean;
  } | null>(null);

  // Estado de la pestaña Historial de Ventas
  const [salesHistory, setSalesHistory] = useState<SaleHistoryItem[]>([]);
  const [historyKpis, setHistoryKpis] = useState<SalesKpiSummary>({
    totalRevenue: 0,
    todayRevenue: 0,
    totalSalesCount: 0,
    averageTicket: 0,
    administrativeSalesCount: 0,
    administrativeSalesRevenue: 0,
    posShiftSalesCount: 0,
    posShiftSalesRevenue: 0,
  });
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [hasLoadedHistory, setHasLoadedHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyMethodFilter, setHistoryMethodFilter] = useState("all");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");
  const [historyOriginFilter, setHistoryOriginFilter] = useState<"all" | "pos" | "administrative">("all");

  // Modal de Anulación de Venta
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [saleToCancel, setSaleToCancel] = useState<SaleHistoryItem | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  // Modal de Reimpresión de Ticket
  const [reprintModalOpen, setReprintModalOpen] = useState(false);
  const [ticketToReprint, setTicketToReprint] = useState<SaleHistoryItem | null>(null);

  // Modal de Devolución Parcial por Ítem (Con PIN de Supervisor)
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [saleToRefund, setSaleToRefund] = useState<SaleHistoryItem | null>(null);
  const [refundQuantities, setRefundQuantities] = useState<Record<number, number>>({});
  const [refundReason, setRefundReason] = useState("");
  const [supervisorPin, setSupervisorPin] = useState("");
  const [refundMethod, setRefundMethod] = useState<"cash" | "card" | "transfer" | "other">("cash");
  const [refundRequestId, setRefundRequestId] = useState<string | null>(null);
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);

  // Modal de Vale / Comprobante de Devolución Térmico (80mm)
  const [refundReceiptOpen, setRefundReceiptOpen] = useState(false);
  const [refundReceiptData, setRefundReceiptData] = useState<RefundReceiptData | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const applyPosContextResult = (
    result: Awaited<ReturnType<typeof getPosContextAction>>,
    refreshCatalog = true
  ) => {
    if (!result.success || !result.currentOperator) {
      setContextError(result.error || "No se pudo verificar tu turno de caja.");
      return;
    }

    setContextError("");
    setCurrentOperator(result.currentOperator);
    setShiftPendingReview(result.shiftPendingReview);
    setShiftRecountRequired(result.shiftRecountRequired);
    setShiftRecountReason(result.shiftRecountReason);
    setActiveShift(result.userShift);
    if (result.userShift || result.shiftPendingReview || result.shiftRecountRequired) setAdministrativeSelected(false);
    try {
      setPendingCheckout(readPendingCheckout(result.currentOperator.id));
    } catch {
      toast.error("No se pudo leer el cobro pendiente de este navegador.");
    }
    if (refreshCatalog) {
      setCatalogRevision((revision) => revision + 1);
    }
  };

  const loadPosData = async () => {
    try {
      applyPosContextResult(await getPosContextAction(), true);
    } catch {
      setContextError("No se pudo verificar tu turno de caja.");
    } finally {
      setLoadingContext(false);
    }
  };

  // Cargar historial de ventas
  const loadHistoryData = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await getSalesHistoryAction();
      if (res.success) {
        setSalesHistory(res.data);
        setHistoryKpis(res.kpis);
      } else {
        toast.error(res.error || "Error al obtener historial de ventas.");
      }
    } catch {
      toast.error("Error al cargar ventas pasadas.");
    } finally {
      setHasLoadedHistory(true);
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPosContextAction(), getPosCatalogAction()])
      .then(([contextResult, catalogResult]) => {
        if (cancelled) return;
        applyPosContextResult(contextResult, false);
        if (catalogResult.success) {
          setCatalog(catalogResult.data);
          setCategories(catalogResult.categories);
          setHasLoadedCatalog(true);
        }
      })
      .catch(() => {
        if (!cancelled) setContextError("No se pudo verificar tu turno de caja.");
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingContext(false);
          setIsLoadingCatalog(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canSell || activeTab !== "pos") return;
    if (catalogRevision === 0 && hasLoadedCatalog) return;
    let current = true;
    Promise.resolve()
      .then(() => {
        if (current && !hasLoadedCatalog) setIsLoadingCatalog(true);
        return getPosCatalogAction();
      })
      .then((result) => {
        if (!current) return;
        if (result.success) {
          setCatalog(result.data);
          setCategories(result.categories);
          setHasLoadedCatalog(true);
          applyFreshCatalogToCart(result.data);
        } else {
          toast.error(result.error || "No se pudo cargar el catálogo.");
        }
      })
      .catch(() => {
        if (current) toast.error("No se pudo cargar el catálogo.");
      })
      .finally(() => {
        if (current) setIsLoadingCatalog(false);
      });
    return () => {
      current = false;
    };
  }, [canSell, activeTab, catalogRevision, hasLoadedCatalog, applyFreshCatalogToCart]);

  const syncCatalogNow = useCallback(async (showSpinner = false) => {
    if (syncingCatalogRef.current) return;
    syncingCatalogRef.current = true;
    if (showSpinner) setIsRefreshingCatalog(true);
    try {
      const [result, contextResult] = await Promise.all([
        getPosCatalogAction(),
        getPosContextAction(),
      ]);
      if (result.success) {
        setCatalog(result.data);
        setCategories(result.categories);
        setHasLoadedCatalog(true);
        applyFreshCatalogToCart(result.data);
      } else if (showSpinner) {
        toast.error(result.error || "No se pudo actualizar el catálogo.");
      }

      if (contextResult.success && contextResult.currentOperator) {
        const hadActiveShift = activeShiftIdRef.current !== null;
        setCurrentOperator(contextResult.currentOperator);
        setShiftPendingReview(contextResult.shiftPendingReview);
        setShiftRecountRequired(contextResult.shiftRecountRequired);
        setShiftRecountReason(contextResult.shiftRecountReason);
        setActiveShift(contextResult.userShift);
        if (contextResult.userShift || contextResult.shiftPendingReview || contextResult.shiftRecountRequired) {
          setAdministrativeSelected(false);
        }
        if (hadActiveShift && !contextResult.userShift) {
          toast.warning(
            contextResult.shiftRecountRequired
              ? "Se solicitó un reconteo de caja. El punto de venta quedó bloqueado."
              : "Tu turno de caja fue cerrado o enviado a revisión."
          );
        }
      }
    } catch {
      if (showSpinner) toast.error("No se pudo actualizar el catálogo.");
    } finally {
      syncingCatalogRef.current = false;
      if (showSpinner) setIsRefreshingCatalog(false);
    }
  }, [applyFreshCatalogToCart]);

  useEffect(() => {
    if (!canSell || activeTab !== "pos" || pendingCheckout !== null || isSubmitting) return;

    const syncWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void syncCatalogNow(false);
      }
    };

    const intervalId = window.setInterval(syncWhenVisible, 30_000);
    document.addEventListener("visibilitychange", syncWhenVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", syncWhenVisible);
    };
  }, [canSell, activeTab, pendingCheckout, isSubmitting, syncCatalogNow]);

  useEffect(() => {
    if (activeTab !== "history") return;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setIsLoadingHistory(true);
        return getSalesHistoryAction();
      })
      .then((res) => {
        if (cancelled) return;
        if (res.success) {
          setSalesHistory(res.data);
          setHistoryKpis(res.kpis);
        } else {
          toast.error(res.error || "Error al obtener historial de ventas.");
        }
      })
      .catch(() => {
        if (!cancelled) toast.error("Error al cargar ventas pasadas.");
      })
      .finally(() => {
        if (!cancelled) {
          setHasLoadedHistory(true);
          setIsLoadingHistory(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  // Cálculos de Totales
  const subtotalCents = useMemo(() => {
    return cart.reduce((sum, item) => sum + toCents(item.price) * item.quantity, 0);
  }, [cart]);
  const subtotal = subtotalCents / 100;

  const discountCents = useMemo(() => {
    const val = parseFloat(discountInput) || 0;
    return Math.max(0, Math.min(toCents(val), subtotalCents));
  }, [discountInput, subtotalCents]);
  const discountAmount = discountCents / 100;

  const totalCents = Math.max(0, subtotalCents - discountCents);
  const total = totalCents / 100;

  // Cálculo de Cambio / Vuelto
  const cashGivenNumeric = parseFloat(cashGivenInput) || 0;
  const cashGivenCents = toCents(cashGivenNumeric);
  const changeAmount = useMemo(() => {
    if (paymentMethod !== "cash") return 0;
    return Math.max(0, cashGivenCents - totalCents) / 100;
  }, [paymentMethod, cashGivenCents, totalCents]);

  // Manejo de Carrito y Control de Stock en tiempo real
  const addToCart = (product: PosProductItem): boolean => {
    if (pendingCheckout) return false;
    if (product.stock <= 0) {
      toast.error(`"${product.name}" está agotado y no puede venderse.`);
      return false;
    }
    const existing = cart.find((i) => i.id === product.id);
    if (existing && existing.quantity >= product.stock) {
      toast.warning(`Stock máximo alcanzado: solo hay ${product.stock} unidades disponibles.`);
      return false;
    }

    setCart((prev) => {
      const current = prev.find((i) => i.id === product.id);
      if (current) {
        if (current.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }

      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          barcode: product.barcode,
          price: product.price,
          quantity: 1,
          maxStock: product.stock,
          image: product.image,
        },
      ];
    });
    return true;
  };

  const updateQuantity = (id: number, delta: number) => {
    if (pendingCheckout) return;
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            if (nextQty > item.maxStock) {
              toast.warning(`Límite de stock: ${item.maxStock} disponibles.`);
              return item;
            }
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (id: number) => {
    if (pendingCheckout) return;
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName("Público General");
    setCustomerTaxId("");
    setPaymentMethod("cash");
    setCashGivenInput("");
    setDiscountInput("0");
    setNotes("");
  };

  // Soporte de pistola lectora de código de barras (USB / Bluetooth HID)
  const findProductByScanCode = (rawInput: string) => {
    const query = rawInput.trim().toLowerCase();
    if (!query) return undefined;
    return (
      catalog.find(
        (p) =>
          (p.barcode &&
            p.barcode !== "-" &&
            p.barcode.trim().toLowerCase() === query) ||
          (p.sku && p.sku.trim().toLowerCase() === query)
      ) ?? catalog.find((p) => p.name.trim().toLowerCase() === query)
    );
  };

  const handleBarcodeSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const raw = searchTerm.trim();
      if (!raw) return;

      const match = findProductByScanCode(raw);
      if (match) {
        if (addToCart(match)) {
          toast.success(`Agregado al ticket: ${match.name}`);
        }
      } else {
        toast.info(`No se encontró ningún producto con código "${raw}".`);
      }
      setSearchTerm("");
      setCatalogPage(1);
      searchInputRef.current?.focus();
    }
  };

  const barcodeScanHandlerRef = useRef<(code: string) => void>(() => {});
  useEffect(() => {
    barcodeScanHandlerRef.current = (rawCode: string) => {
      const match = findProductByScanCode(rawCode);
      if (match) {
        if (addToCart(match)) {
          toast.success(`Agregado al ticket: ${match.name}`);
        }
      } else {
        toast.info(`Código no encontrado: "${rawCode.trim()}"`);
      }
    };
  });

  const canGlobalScan =
    activeTab === "pos" &&
    canSell &&
    !receiptOpen &&
    !reprintModalOpen &&
    !cancelModalOpen &&
    !refundModalOpen &&
    !refundReceiptOpen &&
    !pendingCheckout;

  useEffect(() => {
    if (!canGlobalScan) return;
    let buffer = "";
    let lastKeyTime = 0;

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const now = Date.now();
      if (now - lastKeyTime > 80) {
        buffer = "";
      }
      lastKeyTime = now;

      if (event.key === "Enter" || event.key === "Tab") {
        if (buffer.trim().length >= 4) {
          event.preventDefault();
          const scanned = buffer.trim();
          buffer = "";
          barcodeScanHandlerRef.current(scanned);
        } else {
          buffer = "";
        }
        return;
      }

      if (event.key.length === 1) {
        buffer += event.key;
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [canGlobalScan]);

  const wasReceiptOpenRef = useRef(false);
  useEffect(() => {
    if (wasReceiptOpenRef.current && !receiptOpen && activeTab === "pos" && canSell) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
    wasReceiptOpenRef.current = receiptOpen;
  }, [receiptOpen, activeTab, canSell]);

  // Filtrado de Catálogo en vivo
  const filteredCatalog = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return catalog.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === "Todas" || item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [catalog, searchTerm, selectedCategory]);

  const catalogGroups = useMemo(() => {
    const matches = new Set(filteredCatalog.map(p => p.id));
    const groups = new Map<string, PosProductItem[]>();
    for (const item of catalog) {
      const key = item.modelCode ? `model:${item.modelCode}` : `product:${item.id}`;
      const group = groups.get(key);
      if (group) group.push(item);
      else groups.set(key, [item]);
    }
    return [...groups.values()].filter(group => group.some(item => matches.has(item.id)));
  }, [catalog, filteredCatalog]);

  const categoryCounts = useMemo(() => {
    const groupsByCategory = new Map<string, Set<string>>();
    const allKeys = new Set<string>();
    for (const item of catalog) {
      const key = item.modelCode ? `model:${item.modelCode}` : `product:${item.id}`;
      allKeys.add(key);
      let set = groupsByCategory.get(item.category);
      if (!set) {
        set = new Set<string>();
        groupsByCategory.set(item.category, set);
      }
      set.add(key);
    }
    const counts: Record<string, number> = { Todas: allKeys.size };
    for (const [category, set] of groupsByCategory) {
      counts[category] = set.size;
    }
    return counts;
  }, [catalog]);

  const totalCatalogPages = Math.ceil(catalogGroups.length / CATALOG_PAGE_SIZE) || 1;
  const activeCatalogPage = Math.min(catalogPage, totalCatalogPages);
  const paginatedCatalogGroups = useMemo(() => {
    return catalogGroups.slice(
      (activeCatalogPage - 1) * CATALOG_PAGE_SIZE,
      activeCatalogPage * CATALOG_PAGE_SIZE
    );
  }, [catalogGroups, activeCatalogPage]);

  const selectedVariants = useMemo(
    () => (selectedModel ? catalog.filter((p) => p.modelCode === selectedModel) : []),
    [catalog, selectedModel]
  );

  const variantOptionGroups = useMemo(() => {
    const options = selectedVariants[0]?.modelOptions ?? [];
    return options.filter((opt) =>
      selectedVariants.some((variant) => Boolean(variant.attributes?.[opt.name]))
    );
  }, [selectedVariants]);

  const filteredSelectedVariants = useMemo(() => {
    const activeFilters = Object.entries(variantAttrFilters).filter(([, value]) => Boolean(value));
    if (activeFilters.length === 0) return selectedVariants;
    return selectedVariants.filter((variant) =>
      activeFilters.every(([attrName, value]) => variant.attributes?.[attrName] === value)
    );
  }, [selectedVariants, variantAttrFilters]);

  const selectedModelInCartCount = useMemo(() => {
    const ids = new Set(selectedVariants.map((variant) => variant.id));
    return cart.reduce((sum, item) => sum + (ids.has(item.id) ? item.quantity : 0), 0);
  }, [selectedVariants, cart]);

  // Procesar Cobro de Venta (Server Action con Reglas de Negocio Estrictas)
  const handleProcessCheckout = async () => {
    if (submittingCheckout.current) return;
    if (currentOperator) {
      try {
        const saved = readPendingCheckout(currentOperator.id);
        if (saved) {
          setPendingCheckout(saved);
          await submitCheckout(saved);
          return;
        }
        if (pendingCheckout) {
          toast.error("Vuelve a cargar la página para confirmar el estado del último cobro.");
          return;
        }
      } catch {
        toast.error("No se puede guardar el intento en este navegador. Revisa el almacenamiento local.");
        return;
      }
    }

    if (cart.length === 0) {
      toast.error("El carrito está vacío. Agrega productos para cobrar.");
      return;
    }

    if (!currentOperator) {
      toast.error("Debes seleccionar un operador para procesar la venta.");
      return;
    }

    if (!canSell) {
      toast.error("Elige cómo iniciar la venta.");
      return;
    }

    const rawDiscount = discountInput.trim() === "" ? 0 : Number(discountInput);
    if (!Number.isFinite(rawDiscount) || rawDiscount < 0) {
      toast.error("El descuento debe ser un monto válido mayor o igual a cero.");
      return;
    }
    if (toCents(rawDiscount) > subtotalCents) {
      toast.error("El descuento no puede superar el subtotal de la venta.");
      return;
    }
    const effectiveMethod: "cash" | "card" | "transfer" | "other" =
      (paymentMethod === "card" && !settings.enableCardPayment) ||
      (paymentMethod === "other" && !settings.enableOtherPayment)
        ? "cash"
        : paymentMethod;

    if (effectiveMethod === "cash" && cashGivenInput.trim() !== "") {
      const rawCashGiven = Number(cashGivenInput);
      if (!Number.isFinite(rawCashGiven) || rawCashGiven < 0) {
        toast.error("Ingresa un monto recibido válido.");
        return;
      }
      if (toCents(rawCashGiven) < totalCents) {
        toast.error(
          `El monto recibido (${formatCurrency(rawCashGiven)}) es menor al total (${formatCurrency(total)}).`
        );
        return;
      }
    }

    const salePayload: SaleFormInput = {
        checkoutRequestId: crypto.randomUUID(),
        customerName: customerName.trim() || "Público General",
        customerTaxId: customerTaxId.trim() || null,
        paymentMethod: effectiveMethod,
        cashGiven: effectiveMethod === "cash" ? (cashGivenInput.trim() !== "" ? cashGivenCents / 100 : total) : null,
        changeGiven: effectiveMethod === "cash" ? changeAmount : null,
        discountAmount,
        notes: notes.trim() || null,
        cashShiftId: isAdministrativeSale ? null : (activeShift?.id || null),
        isAdministrativeSale,
        userId: currentOperator.id,
        channel: "pos" as const,
        items: cart.map((i) => ({
          productId: i.id,
          quantity: i.quantity,
          unitPrice: i.price,
        })),
      };

    const attempt: PendingCheckout = {
      payload: salePayload, cart,
      registerName: activeShift?.cashRegisterName,
      shiftNumber: activeShift?.shiftNumber,
    };
    try {
      localStorage.setItem(checkoutStorageKey(currentOperator.id), JSON.stringify(attempt));
    } catch {
      toast.error("No se puede guardar el intento en este navegador. La venta sigue en el carrito.");
      return;
    }
    setPendingCheckout(attempt);
    await submitCheckout(attempt);
  };

  async function submitCheckout(attempt: PendingCheckout) {
    if (submittingCheckout.current) return;
    const { payload } = attempt;
    submittingCheckout.current = true;
    setIsSubmitting(true);
    try {
      const result = await createSaleAction(payload);
      if (result.confirmationPending) {
        toast.error("Venta pendiente de confirmar. Reintenta cuando vuelva la conexión.");
        return;
      }

      localStorage.removeItem(checkoutStorageKey(payload.userId));
      setPendingCheckout(null);

      if (!result.success || !result.data) {
        setCart(attempt.cart);
        setCustomerName(payload.customerName);
        setCustomerTaxId(payload.customerTaxId ?? "");
        setPaymentMethod(payload.paymentMethod);
        setCashGivenInput(payload.cashGiven == null ? "" : String(payload.cashGiven));
        setNotes(payload.notes ?? "");
        setDiscountInput(String(payload.discountAmount));
        toast.error(result.error || "No se pudo procesar la venta.");
        void loadPosData();
        return;
      }

      toast.success(`Venta ${result.data.saleNumber} confirmada`);
      setLastTicket({
        ...result.data,
        customerTaxId: payload.customerTaxId || undefined,
        subtotal: result.data.items.reduce((sum, item) => sum + item.subtotal, 0),
        discountAmount: payload.discountAmount,
        cashRegisterName: attempt.registerName,
        shiftNumber: attempt.shiftNumber,
        cashierName: currentOperator?.name,
        isAdministrativeSale: payload.isAdministrativeSale,
      });
      setReceiptOpen(true);
      clearCart();
      void loadPosData();
    } catch {
      toast.error("Venta pendiente de confirmar. Reintenta cuando vuelva la conexión.");
    } finally {
      submittingCheckout.current = false;
      setIsSubmitting(false);
    }
  }

  // Anular venta desde el Historial
  const handleConfirmCancelSale = async () => {
    if (!saleToCancel) return;
    setIsCancelling(true);
    try {
      const res = await cancelSaleAction(saleToCancel.id, cancelReason);
      if (res.success) {
        toast.success(`Venta ${saleToCancel.saleNumber} anulada. Stock repuesto en Kardex.`);
        setCancelModalOpen(false);
        setSaleToCancel(null);
        setCancelReason("");
        loadHistoryData();
        loadPosData();
      } else {
        toast.error(res.error || "No se pudo anular la venta.");
      }
    } catch {
      toast.error("Error al procesar la anulación.");
    } finally {
      setIsCancelling(false);
    }
  };

  // Abrir modal de devolución parcial con inicialización de cantidades
  const handleOpenRefundModal = (sale: SaleHistoryItem) => {
    setSaleToRefund(sale);
    const initialQty: Record<number, number> = {};
    sale.items.forEach((item) => {
      initialQty[item.id] = 0;
    });
    setRefundQuantities(initialQty);
    setRefundReason("");
    setSupervisorPin("");
    setRefundMethod(
      sale.paymentMethod === "cash" ||
        sale.paymentMethod === "transfer" ||
        (sale.paymentMethod === "card" && settings.enableCardPayment) ||
        (sale.paymentMethod === "other" && settings.enableOtherPayment)
        ? sale.paymentMethod
        : "transfer"
    );
    setRefundRequestId(crypto.randomUUID());
    setRefundModalOpen(true);
  };

  const handleUpdateRefundQty = (saleItemId: number, delta: number, maxReturnable: number) => {
    setRefundQuantities((prev) => {
      const current = prev[saleItemId] || 0;
      const next = Math.max(0, Math.min(maxReturnable, current + delta));
      return { ...prev, [saleItemId]: next };
    });
  };

  const refundProrationMap = useMemo(() => {
    if (!saleToRefund) return null;
    return refundUnitAmounts(saleToRefund.items, saleToRefund.totalAmount);
  }, [saleToRefund]);

  const refundCalculation = useMemo(() => {
    if (!saleToRefund || !refundProrationMap) return { totalAmount: 0, itemsCount: 0, itemsToRefund: [] };
    let totalAmount = 0;
    let itemsCount = 0;
    const itemsToRefund: {
      saleItemId: number;
      productId: number;
      quantityToRefund: number;
      unitPrice: number;
      productName: string;
      sku: string;
    }[] = [];

    saleToRefund.items.forEach((item) => {
      const qty = refundQuantities[item.id] || 0;
      if (qty > 0) {
        totalAmount += refundProrationMap.get(item.id)!(item.returnedQuantity, qty) / 100;
        itemsCount += qty;
        itemsToRefund.push({
          saleItemId: item.id,
          productId: item.productId,
          quantityToRefund: qty,
          unitPrice: item.unitPrice,
          productName: item.productName,
          sku: item.productSku || "",
        });
      }
    });

    return { totalAmount, itemsCount, itemsToRefund };
  }, [saleToRefund, refundQuantities, refundProrationMap]);

  const handleProcessRefund = async () => {
    if (!saleToRefund) return;
    if (refundCalculation.itemsCount === 0) {
      toast.warning("Debes seleccionar al menos 1 unidad a devolver.");
      return;
    }
    if (!supervisorPin.trim() || supervisorPin.trim().length < 4) {
      toast.error("Ingresa el PIN de al menos 4 dígitos de un Administrador o Supervisor.");
      return;
    }
    if (!refundReason.trim()) {
      toast.warning("Por favor especifica el motivo de la devolución (producto defectuoso, talla errónea, etc).");
      return;
    }
    if (refundMethod === "cash" && !activeShift) {
      toast.error("El reintegro en efectivo requiere tener un turno de caja abierto.");
      return;
    }

    const requestIdToSend = refundRequestId || crypto.randomUUID();
    if (!refundRequestId) setRefundRequestId(requestIdToSend);

    setIsSubmittingRefund(true);
    try {
      const res = await refundSaleItemsAction({
        saleId: saleToRefund.id,
        requestId: requestIdToSend,
        items: refundCalculation.itemsToRefund.map((i) => ({
          saleItemId: i.saleItemId,
          quantityToRefund: i.quantityToRefund,
        })),
        reason: refundReason.trim(),
        supervisorPin: supervisorPin.trim(),
        refundMethod,
        cashShiftId: activeShift?.id || null,
      });

      if (!res.success || !res.data) {
        toast.error(res.error || "No se pudo procesar la devolución.");
        return;
      }

      toast.success(
        `Devolución #${res.data.refundNumber} autorizada con éxito. Mercancía reingresada al inventario.`
      );
      setRefundRequestId(null);
      setRefundReceiptData(res.data);
      setRefundModalOpen(false);
      setRefundReceiptOpen(true);
      loadHistoryData();
      loadPosData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error al procesar la devolución.");
    } finally {
      setIsSubmittingRefund(false);
    }
  };

  // Filtrado de Historial de Ventas (con filtro por Origen: Caja vs Administrativa)
  const filteredSalesHistory = useMemo(() => {
    const q = historySearch.toLowerCase().trim();
    return salesHistory.filter((sale) => {
      const matchesQuery =
        !q ||
        sale.saleNumber.toLowerCase().includes(q) ||
        sale.customerName.toLowerCase().includes(q) ||
        sale.cashierName.toLowerCase().includes(q) ||
        (sale.cashRegisterName?.toLowerCase().includes(q) ?? false) ||
        (sale.shiftNumber?.toLowerCase().includes(q) ?? false) ||
        sale.items.some(
          (item) =>
            item.productName.toLowerCase().includes(q) ||
            (item.productSku?.toLowerCase().includes(q) ?? false)
        );

      const matchesMethod =
        historyMethodFilter === "all" || sale.paymentMethod === historyMethodFilter;

      const matchesStatus =
        historyStatusFilter === "all" || sale.status === historyStatusFilter;

      const matchesOrigin =
        historyOriginFilter === "all" ||
        (historyOriginFilter === "administrative" && sale.isAdministrativeSale) ||
        (historyOriginFilter === "pos" && !sale.isAdministrativeSale);

      return matchesQuery && matchesMethod && matchesStatus && matchesOrigin;
    });
  }, [salesHistory, historySearch, historyMethodFilter, historyStatusFilter, historyOriginFilter]);

  // Paginación del historial de ventas (15 registros por página)
  const [historyPage, setHistoryPage] = useState(1);
  const HISTORY_PAGE_SIZE = 15;

  const totalHistoryPages = Math.ceil(filteredSalesHistory.length / HISTORY_PAGE_SIZE) || 1;
  const activeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedSalesHistory = useMemo(() => {
    return filteredSalesHistory.slice(
      (activeHistoryPage - 1) * HISTORY_PAGE_SIZE,
      activeHistoryPage * HISTORY_PAGE_SIZE
    );
  }, [filteredSalesHistory, activeHistoryPage]);

  // Botones de billetes rápidos para agilizar cobro en efectivo
  const quickBills = useMemo(() => {
    const t = Math.ceil(total);
    if (t <= 0) return [10, 20, 50, 100, 200];
    const roundedTen = Math.ceil(t / 10) * 10;
    const roundedFifty = Math.ceil(t / 50) * 50;
    const roundedHundred = Math.ceil(t / 100) * 100;
    const set = new Set([t, roundedTen, roundedFifty, roundedHundred, roundedHundred + 100]);
    return Array.from(set).sort((a, b) => a - b).slice(0, 5);
  }, [total]);

  if (loadingContext) {
    return <VentasLoading />;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      <header className="admin-page-header flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="admin-page-title">Punto de venta</h1>
          {activeTab === "pos" && (
            <p className="admin-page-description">
              {activeShift ? (
                <>
                  Caja activa: <strong className="font-semibold text-admin-text">{activeShift.cashRegisterName}</strong> · {activeShift.shiftNumber}
                </>
              ) : isAdministrativeSale ? (
                <>
                  Modalidad: <strong className="font-semibold text-admin-text">Venta administrativa</strong> (fuera de caja)
                </>
              ) : (
                "Abre una caja o registra una venta administrativa para cobrar."
              )}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "pos" && isAdministrativeSale && cart.length === 0 && !pendingCheckout && (
            <Button variant="outline" onClick={() => setAdministrativeSelected(false)}>Volver a opciones</Button>
          )}
          <div className="admin-segments" role="group" aria-label="Vista de ventas">
            <button type="button" onClick={() => setActiveTab("pos")} aria-pressed={activeTab === "pos"} className="admin-segment">Vender</button>
            <button type="button" onClick={() => setActiveTab("history")} aria-pressed={activeTab === "history"} className="admin-segment">Historial</button>
          </div>
        </div>
      </header>

      {activeTab === "pos" ? (
        <div className="space-y-4">
          {pendingCheckout && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400 bg-admin-card-bg p-4" aria-label="Venta pendiente">
              <div>
                <p className="font-semibold">Venta pendiente de confirmar</p>
                <p className="text-sm text-admin-muted">Reintenta el mismo cobro para recuperar o confirmar el ticket.</p>
              </div>
              <Button onClick={handleProcessCheckout} disabled={isSubmitting}>
                {isSubmitting ? "Confirmando…" : "Reintentar cobro"}
              </Button>
            </section>
          )}
          {contextError ? (
            <div className="flex flex-wrap items-center gap-3 py-3" role="alert">
              <p className="text-sm text-admin-danger">{contextError}</p>
              <Button variant="outline" onClick={() => { setLoadingContext(true); void loadPosData(); }}>Reintentar</Button>
            </div>
          ) : !canSell && !pendingCheckout && (
            <section aria-label="Opciones para iniciar una venta" className="pos-start-options">
              <Link href="/portal/cajas" className="admin-panel pos-start-option">
                <span className="pos-start-icon"><Banknote size={19} aria-hidden /></span>
                <strong>
                  {shiftPendingReview
                    ? "Ver arqueo"
                    : shiftRecountRequired
                    ? "Reconteo solicitado"
                    : "Abrir caja"}
                </strong>
                <span className="text-sm text-admin-muted">
                  {shiftPendingReview
                    ? "Tu cierre está pendiente de aprobación."
                    : shiftRecountRequired
                    ? shiftRecountReason
                      ? `Reconteo requerido: ${shiftRecountReason}`
                      : "Un supervisor solicitó volver a contar tu gaveta en Cajas."
                    : "Inicia tu turno para cobrar en mostrador."}
                </span>
              </Link>
              {canCreateAdministrativeSale && (
                <button type="button" className="admin-panel pos-start-option" onClick={() => setAdministrativeSelected(true)}>
                  <span className="pos-start-icon"><Receipt size={19} aria-hidden /></span>
                  <strong>Crear venta administrativa</strong>
                  <span className="text-sm text-admin-muted">Registra una venta fuera de los turnos de caja.</span>
                </button>
              )}
            </section>
          )}

          {canSell && (
          <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LADO IZQUIERDO: CATÁLOGO DE PRODUCTOS (7 Columnas) */}
            <div className="min-w-0 lg:col-span-7 space-y-4">
              {/* Buscador + Escáner de Códigos de Barra y Selector de Categorías */}
              <div className="admin-panel p-3.5 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    ref={searchInputRef}
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCatalogPage(1);
                    }}
                    onKeyDown={handleBarcodeSearchKeyDown}
                    aria-label="Buscar productos"
                    placeholder="Buscar producto, SKU o código de barras"
                    className="pl-9 pr-10 h-10 text-xs rounded-xl bg-admin-raised border-admin-card-border focus:ring-2 focus:ring-admin-brand/20 focus:border-admin-brand"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm("");
                        setCatalogPage(1);
                      }}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <SearchableCategorySelect
                    categories={categories}
                    value={selectedCategory}
                    counts={categoryCounts}
                    onChange={(cat) => {
                      setSelectedCategory(cat);
                      setCatalogPage(1);
                    }}
                    className="flex-1 sm:w-56 shrink-0"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void syncCatalogNow(true)}
                    disabled={isRefreshingCatalog}
                    aria-label="Actualizar catálogo"
                    title="Actualizar stock y precios"
                    className="h-10 px-3 rounded-xl border-admin-card-border text-slate-600 hover:text-slate-900 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={cn("h-4 w-4", isRefreshingCatalog && "animate-spin")} />
                  </Button>
                </div>
              </div>

            {/* Grid de Productos en Caja */}
            {isLoadingCatalog && !hasLoadedCatalog ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" aria-label="Cargando catálogo">
                {[1, 2, 3, 4, 5, 6].map((card) => (
                  <div
                    key={card}
                    className="rounded-xl bg-admin-card-bg border border-admin-card-border p-3 space-y-2.5"
                  >
                    <Skeleton className="aspect-square w-full rounded-xl bg-admin-raised" />
                    <Skeleton className="h-3 w-16 rounded-md bg-admin-card-border" />
                    <Skeleton className="h-4 w-3/4 rounded-md bg-admin-card-border" />
                    <Skeleton className="h-3 w-1/2 rounded-md bg-admin-card-border" />
                    <div className="pt-2 border-t border-admin-card-border flex items-center justify-between">
                      <Skeleton className="h-4 w-16 rounded-md bg-admin-card-border" />
                      <Skeleton className="h-7 w-7 rounded-lg bg-admin-card-border" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="p-12 text-center bg-admin-card-bg rounded-xl border border-dashed border-admin-card-border">
                <Package className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm font-bold text-admin-secondary">
                  No se encontraron productos disponibles
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Verifica el término de búsqueda o selecciona otra categoría.
                </p>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {paginatedCatalogGroups.map((group) => {
                  const first = group[0];
                  const grouped = group.length > 1;
                  const stock = group.reduce((sum, p) => sum + p.stock, 0);
                  const isOutOfStock = stock <= 0;
                  const prices = group.map((p) => p.price);
                  const min = Math.min(...prices);
                  const max = Math.max(...prices);
                  const name = grouped ? first.baseName : first.name;
                  const ids = new Set(group.map((p) => p.id));
                  const inCart = cart.reduce(
                    (sum, line) => sum + (ids.has(line.id) ? line.quantity : 0),
                    0
                  );

                  return (
                    <button
                      key={first.id}
                      type="button"
                      disabled={isOutOfStock || pendingCheckout !== null}
                      onClick={() => {
                        if (grouped) {
                          setVariantAttrFilters({});
                          setSelectedModel(first.modelCode);
                        } else {
                          addToCart(first);
                        }
                      }}
                      className={cn(
                        "group rounded-xl bg-admin-card-bg border p-3 transition-all flex flex-col justify-between text-left",
                        isOutOfStock
                          ? "opacity-55 border-admin-card-border cursor-not-allowed bg-admin-raised"
                          : "border-admin-card-border hover:border-admin-brand hover:shadow-md cursor-pointer"
                      )}
                    >
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-admin-raised border border-admin-card-border/60 mb-2">
                        <ProductThumbnail
                          src={grouped ? (first.modelImage || first.image) : first.image}
                          alt={name}
                          showEmptyLabel
                          className={cn(
                            "w-full h-full object-cover transition-transform",
                            !isOutOfStock && (grouped ? Boolean(first.modelImage || first.image) : Boolean(first.image)) && "group-hover:scale-105"
                          )}
                        />

                        {grouped && (
                          <div className="absolute top-2 left-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-admin-card-bg/90 text-admin-brand-text border border-admin-card-border backdrop-blur-xs">
                              <Layers className="h-2.5 w-2.5" />
                              {group.length} variantes
                            </span>
                          </div>
                        )}

                        <div className="absolute top-2 right-2">
                          {isOutOfStock ? (
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-rose-600 text-white">
                              Agotado
                            </span>
                          ) : !grouped && first.status === "low_stock" ? (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-amber-500 text-white">
                              {stock} disp.
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-black/60 text-white backdrop-blur-xs">
                              {stock} disp.
                            </span>
                          )}
                        </div>

                        {inCart > 0 && (
                          <div className="absolute bottom-2 left-2 bg-admin-brand text-admin-on-solid text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                            <ShoppingCart className="h-2.5 w-2.5" />
                            <span>{inCart} en ticket</span>
                          </div>
                        )}
                      </div>

                      <div className="w-full min-w-0">
                        <span className="text-[10px] font-bold text-admin-muted uppercase tracking-wider block truncate">
                          {first.category}
                        </span>
                        <h3 className="text-xs font-bold text-admin-text line-clamp-1 group-hover:text-admin-brand-text transition-colors">
                          {name}
                        </h3>
                        <p className="text-[10px] font-mono text-admin-muted mt-0.5 truncate">
                          {grouped ? "Elegir variante" : first.sku}
                        </p>
                      </div>

                      <div className="w-full flex items-center justify-between pt-2 mt-2 border-t border-admin-card-border">
                        <span className="text-sm font-semibold text-admin-text tabular-nums">
                          {formatCurrency(min)}
                          {min !== max && ` – ${formatCurrency(max)}`}
                        </span>
                        <span
                          className={cn(
                            "h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                            isOutOfStock
                              ? "bg-slate-300 dark:bg-slate-700 text-white"
                              : "bg-admin-brand group-hover:bg-admin-brand-hover text-admin-on-solid"
                          )}
                        >
                          {grouped ? <Layers className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {catalogGroups.length > CATALOG_PAGE_SIZE && (
                <div className="admin-panel overflow-hidden">
                  <PaginationBar
                    currentPage={activeCatalogPage}
                    totalPages={totalCatalogPages}
                    totalItems={catalogGroups.length}
                    pageSize={CATALOG_PAGE_SIZE}
                    itemName="productos"
                    onPageChange={(page) => {
                      setCatalogPage(page);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                </div>
              )}
              </>
            )}
          </div>

          {/* LADO DERECHO: TICKET DE CAJA / REGISTRADORA (5 Columnas) */}
          <div
            id="pos-ticket-panel"
            className={cn(
              "min-w-0 lg:col-span-5 lg:sticky lg:top-20 lg:self-start",
              cart.length > 0 && "pb-24 lg:pb-0"
            )}
          >
            <div className="admin-panel p-4 sm:p-5 space-y-4 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto custom-scrollbar">
              <div className="flex items-center justify-between border-b border-admin-card-border pb-3">
                <h2 className="text-base font-semibold text-admin-text">Ticket</h2>
                {cart.length > 0 && (
                  <button type="button" disabled={pendingCheckout !== null} onClick={clearCart}
                    className="text-sm text-admin-muted enabled:hover:text-admin-danger enabled:cursor-pointer">
                    Vaciar
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-admin-card-border bg-admin-raised/50 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-admin-muted">
                  Datos del cliente (opcional)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs text-admin-secondary">
                    Nombre
                    <Input
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Público general"
                    />
                  </label>
                  <label className="grid gap-1 text-xs text-admin-secondary">
                    NIT o CI
                    <Input
                      value={customerTaxId}
                      onChange={(e) => setCustomerTaxId(e.target.value)}
                      placeholder="Opcional"
                    />
                  </label>
                </div>
              </div>

              {/* Lista de Productos en Ticket */}
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1.5 custom-scrollbar">
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    <ShoppingCart className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    Agrega un producto para empezar.
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between p-2.5 rounded-xl bg-admin-raised border border-admin-card-border"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-xs font-bold text-admin-text truncate">
                          {item.name}
                        </p>
                        <span className="text-[10px] text-slate-500 font-medium">
                          {formatCurrency(item.price)} c/u
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 shrink-0">
                        {/* Contador de Cantidad */}
                        <div className="flex items-center border border-admin-card-border rounded-lg bg-admin-card-bg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, -1)}
                            className="size-9 xl:size-6 flex items-center justify-center text-slate-500 hover:bg-admin-raised transition-colors"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold text-admin-text">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, 1)}
                            className="size-9 xl:size-6 flex items-center justify-center text-slate-500 hover:bg-admin-raised transition-colors"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="text-xs font-semibold text-admin-text min-w-[60px] text-right">
                          {formatCurrency(item.price * item.quantity)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="size-9 xl:size-auto grid place-items-center text-slate-400 hover:text-rose-500 p-1 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Selector de Método de Pago */}
              <div className="space-y-1.5 pt-2 border-t border-admin-card-border">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Método de Pago
                </label>
                {(() => {
                  const enabledMethodsCount =
                    2 +
                    (settings.enableCardPayment ? 1 : 0) +
                    (settings.enableOtherPayment ? 1 : 0);
                  const activeMethod =
                    (paymentMethod === "card" && !settings.enableCardPayment) ||
                    (paymentMethod === "other" && !settings.enableOtherPayment)
                      ? "cash"
                      : paymentMethod;
                  return (
                    <div
                      className={cn(
                        "grid gap-2",
                        enabledMethodsCount >= 4
                          ? "grid-cols-2 sm:grid-cols-4"
                          : enabledMethodsCount === 3
                          ? "grid-cols-3"
                          : "grid-cols-2"
                      )}
                    >
                      <button
                        type="button"
                        aria-pressed={activeMethod === "cash"}
                        onClick={() => setPaymentMethod("cash")}
                        className={cn(
                          "h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                          activeMethod === "cash"
                            ? "bg-admin-brand text-white font-semibold"
                            : "bg-admin-raised text-admin-secondary border border-admin-card-border hover:bg-slate-100"
                        )}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        <span>Efectivo</span>
                      </button>

                      {settings.enableCardPayment && (
                        <button
                          type="button"
                          aria-pressed={activeMethod === "card"}
                          onClick={() => setPaymentMethod("card")}
                          className={cn(
                            "h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                            activeMethod === "card"
                              ? "bg-admin-brand text-white font-semibold"
                              : "bg-admin-raised text-admin-secondary border border-admin-card-border hover:bg-slate-100"
                          )}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>Tarjeta</span>
                        </button>
                      )}

                      <button
                        type="button"
                        aria-pressed={activeMethod === "transfer"}
                        onClick={() => setPaymentMethod("transfer")}
                        className={cn(
                          "h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                          activeMethod === "transfer"
                            ? "bg-admin-brand text-white font-semibold"
                            : "bg-admin-raised text-admin-secondary border border-admin-card-border hover:bg-slate-100"
                        )}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>QR</span>
                      </button>

                      {settings.enableOtherPayment && (
                        <button
                          type="button"
                          aria-pressed={activeMethod === "other"}
                          onClick={() => setPaymentMethod("other")}
                          className={cn(
                            "h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                            activeMethod === "other"
                              ? "bg-admin-brand text-white font-semibold"
                              : "bg-admin-raised text-admin-secondary border border-admin-card-border hover:bg-slate-100"
                          )}
                        >
                          <Wallet className="h-3.5 w-3.5" />
                          <span>Otro</span>
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Panel específico de Efectivo: Cálculo de Cambio y Billetes Rápidos */}
              {paymentMethod === "cash" && total > 0 && (
                <div className="p-3 rounded-xl bg-admin-raised border border-admin-card-border space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-admin-secondary">
                      Monto Recibido ({CURRENCY_SYMBOL}):
                    </span>
                    <Input
                      type="number"
                      min={0}
                      step="any"
                      value={cashGivenInput}
                      onChange={(e) => setCashGivenInput(e.target.value)}
                      placeholder={total.toFixed(2)}
                      className="w-28 h-8 text-right font-semibold text-xs rounded-lg bg-admin-card-bg border-slate-300 dark:border-slate-650"
                    />
                  </div>

                  {/* Billetes rápidos */}
                  <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
                    <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0">
                      Rápido:
                    </span>
                    {quickBills.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setCashGivenInput(amount.toString())}
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer",
                          cashGivenNumeric === amount
                            ? "bg-admin-brand text-white border-admin-brand"
                            : "bg-admin-card-bg text-admin-secondary border-admin-card-border hover:border-slate-400"
                        )}
                      >
                        {formatCurrency(amount)}
                      </button>
                    ))}
                  </div>

                  {/* Cambio / Vuelto calculado */}
                  <div className="flex items-center justify-between pt-2 border-t border-admin-card-border text-xs">
                    <span className="font-bold text-admin-secondary">Cambio a entregar:</span>
                    <span
                      className={cn(
                        "font-semibold text-sm",
                        changeAmount > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-500"
                      )}
                    >
                      {formatCurrency(changeAmount)}
                    </span>
                  </div>
                </div>
              )}

              {/* Descuento opcional */}
              {cart.length > 0 && (currentOperator?.role === "admin" || currentOperator?.role === "manager") && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                    <Tag className="h-3 w-3" />
                    Descuento ({CURRENCY_SYMBOL}):
                  </span>
                  <Input
                    type="number"
                    min={0}
                    max={subtotal}
                    step="any"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    className="w-20 h-7 text-right text-xs rounded-lg bg-admin-raised border-admin-card-border"
                  />
                </div>
              )}

              {/* Resumen Financiero y Botón Primario Cobrar */}
              <div className="pt-3 border-t border-admin-card-border space-y-3">
                <div className="space-y-1">
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                  )}
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-xs text-rose-500 font-semibold">
                      <span>Descuento aplicado:</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between pt-1">
                    <span className="text-xs font-bold text-admin-muted uppercase tracking-wider">
                      TOTAL A COBRAR:
                    </span>
                    <span className="text-2xl font-semibold text-admin-text tracking-tight">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>

                <Button
                  disabled={cart.length === 0 || pendingCheckout !== null || isSubmitting}
                  onClick={handleProcessCheckout}
                  className="w-full h-12 rounded-xl bg-admin-brand text-admin-on-solid text-sm font-semibold hover:bg-admin-brand-hover"
                >
                  {isSubmitting ? <><RefreshCw className="h-4 w-4 animate-spin" /> Procesando…</> : `Cobrar ${formatCurrency(total)}`}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Barra Flotante de Acceso Rápido al Ticket en Móvil */}
          {cart.length > 0 && (
            <div className="lg:hidden fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 z-40 bg-admin-inverse text-white p-3 px-4 rounded-xl flex items-center justify-between border border-slate-750">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-admin-brand text-admin-brand-text flex items-center justify-center font-semibold text-xs">
                  {cart.length}
                </div>
                <div>
                  <p className="text-xs text-admin-inverse-muted">Total</p>
                  <p className="text-sm font-semibold text-white">{formatCurrency(total)}</p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  document.getElementById("pos-ticket-panel")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid font-bold text-xs h-9 rounded-xl gap-1.5 cursor-pointer"
              >
                <span>Ver ticket</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}
          </>
          )}
        </div>
      ) : (
        /* =========================================================================
            3. HISTORIAL DE VENTAS Y TICKETS (CON AUDITORÍA DE CAJAS VS ADM. DIRECTA)
            ========================================================================= */
        <div className="space-y-4">
          {isLoadingHistory && !hasLoadedHistory ? (
            <section className="admin-metrics" aria-label="Cargando resumen de ventas">
              {[1, 2, 3].map((metric) => (
                <div key={metric} className="admin-metric">
                  <Skeleton className="h-4 w-24 rounded-md bg-admin-card-border" />
                  <Skeleton className="h-7 w-28 rounded-lg bg-admin-card-border" />
                  <Skeleton className="h-3 w-36 rounded-md bg-admin-card-border" />
                </div>
              ))}
            </section>
          ) : (
            <section className="admin-metrics" aria-label="Resumen de ventas">
              <MetricCard
                label="Total vendido"
                value={formatCurrency(historyKpis.totalRevenue)}
                detail={
                  historyKpis.administrativeSalesCount > 0
                    ? `${historyKpis.posShiftSalesCount} en caja · ${historyKpis.administrativeSalesCount} fuera de caja`
                    : `${historyKpis.totalSalesCount} ${historyKpis.totalSalesCount === 1 ? "transacción" : "transacciones"}`
                }
                icon={Wallet}
              />
              <MetricCard
                label="Ventas de hoy"
                value={formatCurrency(historyKpis.todayRevenue)}
                detail="Neto del día"
                icon={Clock}
              />
              <MetricCard
                label="Ticket promedio"
                value={formatCurrency(historyKpis.averageTicket)}
                detail="Por comprobante"
                icon={Receipt}
              />
            </section>
          )}

          {/* Filtros de Búsqueda del Historial */}
          <div className="admin-panel p-4 flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={historySearch}
                onChange={(e) => {
                  setHistorySearch(e.target.value);
                  setHistoryPage(1);
                }}
                placeholder="Buscar por ticket, producto, SKU, caja, cliente u operador..."
                className="pl-9 h-10 text-xs rounded-xl bg-admin-raised border-admin-card-border"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {/* Filtro por Origen de la Venta (Caja Mostrador vs Venta Administrativa) */}
              <select
                value={historyOriginFilter}
                onChange={(e) => {
                  setHistoryOriginFilter(e.target.value as "all" | "pos" | "administrative");
                  setHistoryPage(1);
                }}
                className="h-10 px-3 text-xs rounded-xl bg-admin-raised border border-admin-card-border text-admin-secondary font-medium cursor-pointer"
              >
                <option value="all">Todos los orígenes</option>
                <option value="pos">En caja</option>
                <option value="administrative">Fuera de caja</option>
              </select>

              {/* Filtro por método */}
              <select
                value={historyMethodFilter}
                onChange={(e) => {
                  setHistoryMethodFilter(e.target.value);
                  setHistoryPage(1);
                }}
                className="h-10 px-3 text-xs rounded-xl bg-admin-raised border border-admin-card-border text-admin-secondary font-medium cursor-pointer"
              >
                <option value="all">Todos los Métodos</option>
                <option value="cash">Efectivo</option>
                {(settings.enableCardPayment || historyMethodFilter === "card") && (
                  <option value="card">Tarjeta</option>
                )}
                <option value="transfer">QR</option>
                {(settings.enableOtherPayment || historyMethodFilter === "other") && (
                  <option value="other">Otro</option>
                )}
              </select>

              {/* Filtro por estado */}
              <select
                value={historyStatusFilter}
                onChange={(e) => {
                  setHistoryStatusFilter(e.target.value);
                  setHistoryPage(1);
                }}
                className="h-10 px-3 text-xs rounded-xl bg-admin-raised border border-admin-card-border text-admin-secondary font-medium cursor-pointer"
              >
                <option value="all">Todos los Estados</option>
                <option value="completed">Completadas</option>
                <option value="refunded">Devoluciones</option>
                <option value="cancelled">Anuladas</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={loadHistoryData}
                disabled={isLoadingHistory}
                className="h-10 px-3 rounded-xl border-admin-card-border text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RefreshCw className={cn("h-4 w-4", isLoadingHistory && "animate-spin")} />
              </Button>
            </div>
          </div>

          {/* Tabla de Ventas */}
          <div className="admin-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Fecha y Hora</th>
                    <th className="py-3 px-4">Canal / Origen</th>
                    <th className="py-3 px-4">Operador</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Método</th>
                    <th className="py-3 px-4 font-semibold">Monto Total</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-admin-card-border font-medium text-admin-secondary">
                  {isLoadingHistory && !hasLoadedHistory ? (
                    [1, 2, 3, 4, 5, 6].map((row) => (
                      <tr key={row}>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-4 w-24 rounded-md bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-4 w-24 rounded-md bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-4 w-24 rounded-md bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <Skeleton className="h-4 w-28 rounded-md bg-admin-card-border" />
                            <Skeleton className="h-3 w-16 rounded-md bg-admin-card-border" />
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-4 w-24 rounded-md bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-5 w-20 rounded-md bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-4 w-16 rounded-md bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-5 w-24 rounded-full mx-auto bg-admin-card-border" />
                        </td>
                        <td className="py-3.5 px-4">
                          <Skeleton className="h-8 w-20 rounded-lg ml-auto bg-admin-card-border" />
                        </td>
                      </tr>
                    ))
                  ) : paginatedSalesHistory.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-slate-400">
                        No se registraron ventas coincidentes.
                      </td>
                    </tr>
                  ) : (
                    paginatedSalesHistory.map((sale) => (
                      <tr key={sale.id} className="hover:bg-admin-raised transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-admin-text">
                          #{sale.saleNumber}
                        </td>
                        <td className="py-3.5 px-4 text-admin-muted whitespace-nowrap">
                          {sale.createdAt}
                        </td>
                        <td className="py-3.5 px-4">
                          {sale.isAdministrativeSale ? "Fuera de caja" : sale.cashRegisterName || "Caja"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-admin-text block">{sale.cashierName}</span>
                          <span className="text-[10px] text-slate-400">
                            {ROLE_LABELS[sale.userRole || ""] ?? "Usuario"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-admin-text">
                          {sale.customerName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-admin-raised text-admin-secondary capitalize">
                            {sale.paymentMethod === "cash"
                              ? "Efectivo"
                              : sale.paymentMethod === "transfer"
                              ? "QR"
                              : sale.paymentMethod === "card"
                              ? "Tarjeta"
                              : "Otro"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {sale.refundedAmount && sale.refundedAmount > 0 ? (
                            <div className="flex flex-col">
                              <span className="font-semibold text-admin-text">
                                {formatCurrency(sale.netAmount ?? (sale.totalAmount - sale.refundedAmount))}
                              </span>
                              <div className="flex items-center gap-1.5 text-[10px]">
                                <span className="text-slate-400 line-through">
                                  {formatCurrency(sale.totalAmount)}
                                </span>
                                <span className="font-bold text-amber-600">
                                  (-{formatCurrency(sale.refundedAmount)})
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="font-semibold text-admin-text">
                              {formatCurrency(sale.totalAmount)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                sale.status === "completed"
                                  ? "bg-emerald-500"
                                  : sale.status === "refunded"
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                              )}
                            />
                            <span
                              className={cn(
                                sale.status === "completed"
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : sale.status === "refunded"
                                  ? "text-amber-700 dark:text-amber-400"
                                  : "text-rose-700 dark:text-rose-400"
                              )}
                            >
                              {sale.status === "completed"
                                ? "Completada"
                                : sale.status === "refunded"
                                ? (sale.netAmount !== undefined && sale.netAmount <= 0
                                    ? "Devolución Total"
                                    : "Devolución Parcial")
                                : "Anulada"}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Ver / Reimprimir ticket (Siempre disponible para consulta) */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setTicketToReprint(sale);
                                setReprintModalOpen(true);
                              }}
                              className="h-8 rounded-lg text-xs gap-1 border-admin-card-border text-admin-secondary hover:text-slate-900 cursor-pointer"
                            >
                              <Printer className="h-3 w-3" />
                              <span>Ticket</span>
                            </Button>

                            {/* Validación de Aislamiento por Caja: Un cajero no puede operar ventas de otra caja */}
                            {(() => {
                              const canManageSale =
                                currentOperator?.role === "admin" ||
                                currentOperator?.role === "manager" ||
                                (activeShift && sale.cashShiftId === activeShift.id) ||
                                sale.userId === currentOperator?.id;

                              if (!canManageSale) {
                                return (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-admin-raised px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-750"
                                    title="Venta cobrada en otra caja · Solo lectura para este cajero"
                                  >
                                    <Lock className="h-3 w-3 text-slate-400" />
                                    <span>Otra caja</span>
                                  </span>
                                );
                              }

                              return (
                                <>
                                  {/* Devolución de productos (con PIN supervisor) */}
                                  {(sale.status === "completed" || sale.status === "refunded") &&
                                    sale.items.some((it) => it.returnableQuantity > 0) && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleOpenRefundModal(sale)}
                                      className="h-8 rounded-lg text-xs gap-1 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                                      title="Devolución parcial de productos con reposición al Kardex"
                                    >
                                      <RotateCcw className="h-3 w-3" />
                                      <span className="hidden sm:inline">Devolver</span>
                                    </Button>
                                  )}

                                  {/* Anular venta completa */}
                                  {(currentOperator?.role === "admin" || currentOperator?.role === "manager") &&
                                    sale.status === "completed" &&
                                    sale.canCancelInShift && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setCancelReason("");
                                        setSaleToCancel(sale);
                                        setCancelModalOpen(true);
                                      }}
                                      className="h-8 rounded-lg text-xs gap-1 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                      title="Anulación completa del ticket"
                                    >
                                      <Ban className="h-3 w-3" />
                                      <span className="hidden sm:inline">Anular</span>
                                    </Button>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={activeHistoryPage}
              totalPages={totalHistoryPages}
              totalItems={filteredSalesHistory.length}
              pageSize={HISTORY_PAGE_SIZE}
              itemName="tickets"
              onPageChange={setHistoryPage}
            />
          </div>
        </div>
      )}

      {/* =========================================================================
          4. MODAL DE COMPROBANTE TÉRMICO / TICKET DE VENTA (80MM READY)
          ========================================================================= */}
      <Dialog
        open={selectedVariants.length > 0}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedModel(null);
            setVariantAttrFilters({});
          }
        }}
      >
        <DialogContent className="admin-panel sm:max-w-lg max-h-[85dvh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{selectedVariants[0]?.baseName}</DialogTitle>
            <DialogDescription>
              Elige una o varias variantes para añadirlas al ticket.
            </DialogDescription>
          </DialogHeader>

          {variantOptionGroups.length > 0 && (
            <div className="space-y-2.5 pb-2 border-b border-admin-card-border">
              {variantOptionGroups.map((opt) => {
                const selectedValue = variantAttrFilters[opt.name] || "";
                const availableValues = opt.values.filter((val) =>
                  selectedVariants.some((variant) => variant.attributes?.[opt.name] === val.name)
                );
                if (availableValues.length === 0) return null;
                return (
                  <div key={opt.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-admin-secondary">{opt.name}</span>
                      {selectedValue && (
                        <button
                          type="button"
                          onClick={() =>
                            setVariantAttrFilters((prev) => ({ ...prev, [opt.name]: "" }))
                          }
                          className="text-admin-brand-text hover:underline cursor-pointer"
                        >
                          Mostrar todos
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {availableValues.map((val) => {
                        const active = selectedValue === val.name;
                        return (
                          <button
                            key={val.name}
                            type="button"
                            onClick={() =>
                              setVariantAttrFilters((prev) => ({
                                ...prev,
                                [opt.name]: active ? "" : val.name,
                              }))
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                              active
                                ? "border-admin-brand bg-admin-brand text-admin-on-solid"
                                : "border-admin-card-border bg-admin-raised text-admin-secondary hover:border-admin-brand/50"
                            )}
                          >
                            {val.hex && (
                              <span
                                className="size-3 rounded-full border border-black/15 shrink-0"
                                style={{ backgroundColor: val.hex }}
                              />
                            )}
                            <span>{val.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2.5 overflow-y-auto pr-1 custom-scrollbar">
            {filteredSelectedVariants.length === 0 ? (
              <p className="py-6 text-center text-xs text-admin-muted">
                No hay variantes que coincidan con los filtros elegidos.
              </p>
            ) : (
              filteredSelectedVariants.map((p) => {
                const qtyInCart = cart.find((line) => line.id === p.id)?.quantity ?? 0;
                const outOfStock = p.stock <= 0;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "w-full flex items-center justify-between gap-3 rounded-xl border border-admin-card-border bg-admin-card-bg p-3 transition-colors",
                      outOfStock && "opacity-55 bg-admin-raised"
                    )}
                  >
                    <button
                      type="button"
                      disabled={outOfStock || pendingCheckout !== null}
                      onClick={() => addToCart(p)}
                      className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ProductThumbnail
                        src={p.image}
                        alt={p.name}
                        className="size-11 rounded-lg object-cover border border-admin-card-border shrink-0"
                      />
                      {p.variantColor && (
                        <span
                          className="size-4 rounded-[5px] border border-black/15 shrink-0"
                          style={{ backgroundColor: p.variantColor }}
                        />
                      )}
                      <span className="flex-1 min-w-0">
                        <span className="text-xs font-semibold text-admin-text flex items-center gap-2 flex-wrap">
                          <span className="truncate">{p.variant}</span>
                        </span>
                        <small className="block font-mono text-[11px] text-admin-muted mt-0.5 truncate">
                          {p.sku}
                        </small>
                      </span>
                      <span className="text-right shrink-0">
                        <span className="block text-sm font-semibold text-admin-text tabular-nums">
                          {formatCurrency(p.price)}
                        </span>
                        <small
                          className={cn(
                            "block text-[11px] font-medium tabular-nums",
                            outOfStock ? "text-rose-600 dark:text-rose-400" : "text-admin-muted"
                          )}
                        >
                          {outOfStock ? "Agotado" : `${p.stock} disp.`}
                        </small>
                      </span>
                    </button>

                    <div className="shrink-0">
                      {qtyInCart > 0 ? (
                        <div className="flex items-center border border-admin-card-border rounded-lg bg-admin-raised overflow-hidden">
                          <button
                            type="button"
                            disabled={pendingCheckout !== null}
                            onClick={() => updateQuantity(p.id, -1)}
                            aria-label={`Restar una unidad de ${p.variant || p.name}`}
                            className="h-8 w-7 flex items-center justify-center text-slate-600 hover:bg-admin-card-bg cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold text-admin-text tabular-nums">
                            {qtyInCart}
                          </span>
                          <button
                            type="button"
                            disabled={pendingCheckout !== null || qtyInCart >= p.stock}
                            onClick={() => addToCart(p)}
                            aria-label={`Agregar otra unidad de ${p.variant || p.name}`}
                            className="h-8 w-7 flex items-center justify-center text-slate-600 hover:bg-admin-card-bg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={outOfStock || pendingCheckout !== null}
                          onClick={() => addToCart(p)}
                          aria-label={`Agregar ${p.variant || p.name}`}
                          className="h-8 px-2.5 rounded-lg bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <DialogFooter className="pt-2 border-t border-admin-card-border flex items-center justify-between sm:justify-between gap-2">
            <span className="text-xs text-admin-muted">
              {selectedModelInCartCount > 0
                ? `${selectedModelInCartCount} ${selectedModelInCartCount === 1 ? "unidad" : "unidades"} en el ticket`
                : "Haz clic en una variante para agregar"}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setSelectedModel(null);
                setVariantAttrFilters({});
              }}
              className="h-9 px-4 rounded-xl bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid text-xs font-bold cursor-pointer"
            >
              Listo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="sm:max-w-xs w-[calc(100vw-2rem)] p-0 rounded-xl bg-white text-slate-900 border border-slate-200 max-h-[88dvh] flex flex-col overflow-hidden print:max-h-none print:overflow-visible print:p-0 print:border-none print:shadow-none">
          <div className="thermal-scroll-area flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 print:overflow-visible print:p-0">
          <div id={receiptOpen ? "thermal-receipt" : undefined} className="space-y-3 font-mono text-xs">
            {/* Encabezado del ticket */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="text-base font-semibold tracking-tight uppercase break-words">
                {settings.storeName}
              </h2>
              {settings.storeAddress.trim() && (
                <p className="text-[10px] text-slate-500 mt-0.5 break-words">
                  {settings.storeAddress}
                </p>
              )}
              {settings.storePhone.trim() && (
                <p className="text-[10px] text-slate-500 break-words">
                  Tel: {settings.storePhone}
                </p>
              )}
              <div className="mt-2 text-[11px] font-bold text-slate-800">
                Ticket: <span>#{lastTicket?.saleNumber}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Fecha: {lastTicket?.createdAt || "Hoy"}
              </p>
            </div>

            {/* Datos del Cliente, Operador y Caja */}
            <div className="space-y-0.5 text-[11px] text-slate-600 pb-2 border-b border-dashed border-slate-200">
              {lastTicket?.cashRegisterName ? (
                <>
                  <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                    <span className="shrink-0">Terminal / Caja:</span>
                    <span className="font-bold text-slate-800 text-right break-words min-w-0">
                      {lastTicket.cashRegisterName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                    <span className="shrink-0">Turno:</span>
                    <span className="text-right tabular-nums">{lastTicket.shiftNumber}</span>
                  </div>
                </>
              ) : lastTicket?.isAdministrativeSale ? (
                <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                  <span className="shrink-0">Modalidad:</span>
                  <span className="font-bold text-slate-800 text-right">Venta Administrativa</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                <span className="shrink-0">Operador:</span>
                <span className="font-bold text-slate-800 text-right break-words min-w-0">
                  {lastTicket?.cashierName || currentOperator?.name || "Operador"}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-1 border-t border-slate-100">
                <span className="shrink-0">Cliente:</span>
                <span className="font-bold text-slate-800 text-right break-words min-w-0">
                  {lastTicket?.customerName}
                </span>
              </div>
              {lastTicket?.customerTaxId && (
                <div className="flex justify-between gap-2">
                  <span className="shrink-0">NIT / CI:</span>
                  <span className="font-bold text-slate-800 text-right break-words min-w-0">{lastTicket.customerTaxId}</span>
                </div>
              )}
            </div>

            {/* Detalle de ítems */}
            <div className="space-y-1.5 py-1">
              <div className="flex justify-between gap-2 text-[10px] font-bold text-slate-400 uppercase">
                <span>Cant · Producto</span>
                <span className="shrink-0">Subtotal</span>
              </div>
              {lastTicket?.items.map((item) => (
                <div key={item.id} className="thermal-item flex justify-between gap-2 text-[11px] items-start">
                  <div className="min-w-0 flex-1 break-words leading-snug">
                    <span className="font-bold">{item.quantity}x</span> {item.productName}
                  </div>
                  <span className="font-bold shrink-0 tabular-nums text-right">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>

            {/* Totales y Liquidación */}
            <div className="pt-2 border-t border-dashed border-slate-300 space-y-1">
              {lastTicket && lastTicket.discountAmount > 0 && (
                <div className="flex justify-between gap-2 text-[11px] text-slate-500">
                  <span>Subtotal:</span>
                  <span className="tabular-nums shrink-0">{formatCurrency(lastTicket.subtotal)}</span>
                </div>
              )}
              {lastTicket && lastTicket.discountAmount > 0 && (
                <div className="flex justify-between gap-2 text-[11px] text-rose-600">
                  <span>Descuento:</span>
                  <span className="tabular-nums shrink-0">-{formatCurrency(lastTicket.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-sm font-semibold text-slate-900 pt-1 border-t border-slate-100">
                <span>TOTAL:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(lastTicket?.totalAmount)}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-slate-500 pt-1">
                <span>Método de pago:</span>
                <span className="font-bold uppercase text-slate-700">
                  {lastTicket?.paymentMethod === "cash"
                    ? "Efectivo"
                    : lastTicket?.paymentMethod === "card"
                    ? "Tarjeta"
                    : lastTicket?.paymentMethod === "transfer"
                    ? "QR"
                    : lastTicket?.paymentMethod}
                </span>
              </div>

              {lastTicket?.paymentMethod === "cash" && lastTicket.cashGiven !== null && (
                <>
                  <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                    <span>Monto Recibido:</span>
                    <span className="tabular-nums shrink-0">{formatCurrency(lastTicket.cashGiven)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-[11px] font-bold text-emerald-700">
                    <span>Cambio / Vuelto:</span>
                    <span className="tabular-nums shrink-0">{formatCurrency(lastTicket.changeGiven || 0)}</span>
                  </div>
                </>
              )}
            </div>

            {/* Pie del ticket */}
            <div className="text-center text-[10px] text-slate-400 pt-3 border-t border-dashed border-slate-300 space-y-1">
              {(settings.ticketFooter.trim() || "¡GRACIAS POR SU COMPRA!")
                .split(/\r?\n/)
                .filter(Boolean)
                .map((line, index) => (
                  <p key={index} className={index === 0 ? "font-bold text-slate-700 break-words" : "break-words"}>
                    {line}
                  </p>
                ))}
            </div>
          </div>
          </div>

          <div className="shrink-0 flex items-center gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50/90 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReceiptOpen(false)}
              className="flex-1 text-xs h-9 rounded-xl border-slate-200"
            >
              Cerrar
            </Button>
            <Button
              size="sm"
              onClick={() => {
                window.print();
              }}
              className="flex-1 text-xs h-9 rounded-xl bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid font-bold gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          5. MODAL DE REIMPRESIÓN DE TICKET DESDE HISTORIAL
          ========================================================================= */}
      <Dialog open={reprintModalOpen} onOpenChange={setReprintModalOpen}>
        <DialogContent className="sm:max-w-xs w-[calc(100vw-2rem)] p-0 rounded-xl bg-white text-slate-900 border border-slate-200 max-h-[88dvh] flex flex-col overflow-hidden print:max-h-none print:overflow-visible print:p-0 print:border-none print:shadow-none">
          <div className="thermal-scroll-area flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 print:overflow-visible print:p-0">
          <div id={!receiptOpen && reprintModalOpen ? "thermal-receipt" : undefined} className="space-y-3 font-mono text-xs">
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="text-base font-semibold tracking-tight uppercase break-words">
                {settings.storeName}
              </h2>
              {settings.storeAddress.trim() && (
                <p className="text-[10px] text-slate-500 mt-0.5 break-words">
                  {settings.storeAddress}
                </p>
              )}
              {settings.storePhone.trim() && (
                <p className="text-[10px] text-slate-500 break-words">
                  Tel: {settings.storePhone}
                </p>
              )}
              <div className="mt-1 text-[11px] font-bold text-slate-800">
                Ticket: <span>#{ticketToReprint?.saleNumber}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Fecha: {ticketToReprint?.createdAt}
              </p>
              {ticketToReprint?.status === "cancelled" && (
                <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                  TICKET ANULADO
                </span>
              )}
            </div>

            <div className="space-y-0.5 text-[11px] text-slate-600 pb-2 border-b border-dashed border-slate-200">
              {ticketToReprint?.cashRegisterName ? (
                <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                  <span className="shrink-0">Caja / Turno:</span>
                  <span className="font-bold text-slate-800 text-right break-words min-w-0">
                    {ticketToReprint?.cashRegisterName || "Caja"} ({ticketToReprint?.shiftNumber || "Turno"})
                  </span>
                </div>
              ) : ticketToReprint?.isAdministrativeSale ? (
                <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                  <span className="shrink-0">Modalidad:</span>
                  <span className="font-bold text-slate-800 text-right">Venta Administrativa</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                <span className="shrink-0">Operador:</span>
                <span className="font-bold text-slate-800 text-right break-words min-w-0">{ticketToReprint?.cashierName}</span>
              </div>
              <div className="flex justify-between gap-2 pt-1 border-t border-slate-100">
                <span className="shrink-0">Cliente:</span>
                <span className="font-bold text-slate-800 text-right break-words min-w-0">{ticketToReprint?.customerName}</span>
              </div>
              {ticketToReprint?.customerTaxId && (
                <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                  <span className="shrink-0">NIT / CI:</span>
                  <span className="font-bold text-slate-800 text-right break-words min-w-0">{ticketToReprint.customerTaxId}</span>
                </div>
              )}
            </div>

            {(() => {
              const reprintProrationMap = ticketToReprint
                ? refundUnitAmounts(ticketToReprint.items, ticketToReprint.totalAmount)
                : null;
              return (
                <div className="space-y-1.5 py-1">
                  {ticketToReprint?.items.map((item) => {
                    const returnedSubtotal =
                      item.returnedQuantity > 0 && reprintProrationMap
                        ? (reprintProrationMap.get(item.id)?.(0, item.returnedQuantity) ?? 0) / 100
                        : 0;
                    return (
                      <div key={item.id} className="thermal-item flex justify-between gap-2 text-[11px] items-start">
                        <div className="min-w-0 flex-1 break-words leading-snug">
                          <span className="font-bold">{item.quantity}x</span> {item.productName}
                          {item.returnedQuantity > 0 && (
                            <span className="block text-[10px] text-amber-700 font-semibold">
                              Devueltas: {item.returnedQuantity} unid. (-{formatCurrency(returnedSubtotal)})
                            </span>
                          )}
                        </div>
                        <span className="font-bold shrink-0 tabular-nums text-right">{formatCurrency(item.subtotal)}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            <div className="pt-2 border-t border-dashed border-slate-300 space-y-1">
              {(ticketToReprint?.discountAmount || 0) > 0 && (
                <>
                  <div className="flex justify-between gap-2 text-[11px] text-slate-500">
                    <span>Subtotal:</span>
                    <span className="tabular-nums shrink-0">{formatCurrency(ticketToReprint?.subtotal)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-[11px] text-emerald-700 font-bold">
                    <span>Descuento:</span>
                    <span className="tabular-nums shrink-0">-{formatCurrency(ticketToReprint?.discountAmount || 0)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between gap-2 text-[11px] text-slate-500">
                <span>Total Venta Original:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(ticketToReprint?.totalAmount)}</span>
              </div>
              {(ticketToReprint?.refundedAmount || 0) > 0 && (
                <div className="flex justify-between gap-2 text-[11px] text-amber-700 font-bold">
                  <span>Devolución de Productos:</span>
                  <span className="tabular-nums shrink-0">-{formatCurrency(ticketToReprint?.refundedAmount || 0)}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-sm font-semibold text-slate-900 pt-1 border-t border-slate-200">
                <span>TOTAL NETO COBRADO:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(ticketToReprint?.netAmount ?? (ticketToReprint?.totalAmount || 0))}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-slate-500 pt-1">
                <span>Método:</span>
                <span className="font-bold uppercase text-slate-700">
                  {ticketToReprint?.paymentMethod === "cash"
                    ? "Efectivo"
                    : ticketToReprint?.paymentMethod === "card"
                    ? "Tarjeta"
                    : ticketToReprint?.paymentMethod === "transfer"
                    ? "QR"
                    : "Otro"}
                </span>
              </div>
              {ticketToReprint?.paymentMethod === "cash" && ticketToReprint.cashGiven !== null && (
                <>
                  <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                    <span>Monto Recibido:</span>
                    <span className="tabular-nums shrink-0">{formatCurrency(ticketToReprint.cashGiven)}</span>
                  </div>
                  <div className="flex justify-between gap-2 text-[11px] font-bold text-emerald-700">
                    <span>Cambio / Vuelto:</span>
                    <span className="tabular-nums shrink-0">{formatCurrency(ticketToReprint.changeGiven || 0)}</span>
                  </div>
                </>
              )}
              {ticketToReprint?.notes && (
                <div className="mt-2 p-2 rounded bg-slate-50 text-[10px] text-slate-600 border border-slate-200 leading-snug break-words">
                  <span className="font-bold block text-slate-700">Auditoría / Devolución:</span>
                  <span>{ticketToReprint.notes}</span>
                </div>
              )}
            </div>

            {/* Pie del ticket */}
            <div className="text-center text-[10px] text-slate-400 pt-3 border-t border-dashed border-slate-300 space-y-1">
              {(settings.ticketFooter.trim() || "¡GRACIAS POR SU COMPRA!")
                .split(/\r?\n/)
                .filter(Boolean)
                .map((line, index) => (
                  <p key={index} className={index === 0 ? "font-bold text-slate-700 break-words" : "break-words"}>
                    {line}
                  </p>
                ))}
            </div>
          </div>
          </div>

          <div className="shrink-0 flex items-center gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50/90 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setReprintModalOpen(false)}
              className="flex-1 text-xs h-9 rounded-xl border-slate-200"
            >
              Cerrar
            </Button>
            <Button
              size="sm"
              onClick={() => window.print()}
              className="flex-1 text-xs h-9 rounded-xl bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid font-bold gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          6. MODAL DE CONFIRMACIÓN DE ANULACIÓN DE VENTA
          ========================================================================= */}
      <Dialog open={cancelModalOpen} onOpenChange={setCancelModalOpen}>
        <DialogContent className="sm:max-w-md p-6 admin-panel">
          <DialogHeader>
            <div className="h-10 w-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mb-2">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-semibold text-admin-text">
              Anular Venta #{saleToCancel?.saleNumber}
            </DialogTitle>
            <DialogDescription className="text-xs text-admin-muted">
              Al anular esta venta, las existencias se reintegrarán automáticamente al inventario
              y se asentará un movimiento compensatorio de devolución en el Kardex.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-xl bg-admin-raised border border-slate-200/80 dark:border-slate-750 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente:</span>
                <span className="font-bold text-admin-text">{saleToCancel?.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Monto Cobrado:</span>
                <span className="font-semibold text-admin-text">
                  {formatCurrency(saleToCancel?.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Artículos a reponer:</span>
                <span className="font-bold text-admin-text">{saleToCancel?.itemsCount} unidades</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-admin-secondary">
                Motivo de la anulación (Obligatorio o recomendado)
              </label>
              <Input
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ej. Devolución de cliente, error de cobro, producto dañado..."
                className="h-9 text-xs rounded-xl bg-admin-raised border-admin-card-border"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isCancelling}
              onClick={() => setCancelModalOpen(false)}
              className="text-xs h-9 rounded-xl border-slate-200"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isCancelling}
              onClick={handleConfirmCancelSale}
              className="text-xs h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold gap-1.5"
            >
              {isCancelling ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Anulando...</span>
                </>
              ) : (
                <>
                  <Ban className="h-3.5 w-3.5" />
                  <span>Confirmar Anulación</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          7. MODAL DE DEVOLUCIÓN PARCIAL / POR ÍTEM CON AUTORIZACIÓN PIN SUPERVISOR
          ========================================================================= */}
      <Dialog open={refundModalOpen} onOpenChange={setRefundModalOpen}>
        <DialogContent className="sm:max-w-xl p-6 admin-panel max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mb-1">
              <RotateCcw className="h-5 w-5" />
            </div>
            <DialogTitle className="text-base font-semibold text-admin-text">
              Devolución de Artículos · Ticket #{saleToRefund?.saleNumber}
            </DialogTitle>
            <DialogDescription className="text-xs text-admin-muted">
              Selecciona las unidades exactas a devolver. Los artículos regresarán al inventario físico
              con asiento en Kardex y se ajustará el saldo de la caja.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            {/* Resumen del ticket original */}
            <div className="p-3 rounded-xl bg-admin-raised border border-admin-card-border grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase">Cliente</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                  {saleToRefund?.customerName}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block uppercase">Total Original</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 block">
                  {formatCurrency(saleToRefund?.totalAmount)}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-[10px] text-slate-400 block uppercase">Canal / Caja</span>
                <span className="font-bold text-slate-800 dark:text-slate-200 block">
                  {saleToRefund?.isAdministrativeSale
                    ? "Adm. Directa"
                    : saleToRefund?.cashRegisterName || "Caja Mostrador"}
                </span>
              </div>
            </div>

            {/* Selector de ítems para devolución con steppers */}
            <div className="space-y-2">
              <label className="font-bold text-slate-800 dark:text-slate-200 block">
                Productos del Ticket (Elige unidades a reingresar):
              </label>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1.5 custom-scrollbar">
                {saleToRefund?.items.map((item) => {
                  const returned = item.returnedQuantity || 0;
                  const maxReturnable =
                    item.returnableQuantity ?? Math.max(0, item.quantity - returned);
                  const selectedQty = refundQuantities[item.id] || 0;
                  const itemRefundSubtotal =
                    selectedQty > 0 && refundProrationMap
                      ? (refundProrationMap.get(item.id)?.(returned, selectedQty) ?? 0) / 100
                      : 0;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                        selectedQty > 0
                          ? "bg-amber-50/60 dark:bg-amber-950/20 border-amber-300 dark:border-amber-700/60"
                          : "bg-admin-raised border-admin-card-border"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-admin-text truncate">
                            {item.productName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            SKU: {item.productSku || "N/A"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                          <span>Compradas: <strong>{item.quantity}</strong></span>
                          {returned > 0 && (
                            <span className="text-amber-600 font-medium">
                              Ya devueltas: {returned}
                            </span>
                          )}
                          <span>Disponibles para devolución: <strong className="text-admin-secondary">{maxReturnable}</strong></span>
                        </div>
                      </div>

                      {/* Stepper de unidades a devolver */}
                      {maxReturnable <= 0 ? (
                        <span className="text-[10px] font-bold text-slate-400 bg-admin-raised px-2 py-1 rounded-lg">
                          Devuelto al 100%
                        </span>
                      ) : (
                        <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                          <div className="flex items-center border border-admin-card-border rounded-lg bg-admin-card-bg overflow-hidden">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={selectedQty <= 0}
                              onClick={() => handleUpdateRefundQty(item.id, -1, maxReturnable)}
                              className="h-7 w-7 rounded-none text-slate-600 hover:bg-slate-100"
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center font-bold text-xs text-admin-text">
                              {selectedQty}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              disabled={selectedQty >= maxReturnable}
                              onClick={() => handleUpdateRefundQty(item.id, 1, maxReturnable)}
                              className="h-7 w-7 rounded-none text-slate-600 hover:bg-slate-100"
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="w-20 text-right">
                            <span className="font-semibold text-admin-text block text-xs">
                              {formatCurrency(itemRefundSubtotal)}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              {formatCurrency(item.unitPrice)} c/u
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Configuración de Reintegro y Motivo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-admin-card-border">
              <div className="space-y-1.5">
                <label className="font-bold text-admin-secondary">
                  Método de Reintegro
                </label>
                <select
                  value={refundMethod}
                  onChange={(e) =>
                    setRefundMethod(e.target.value as "cash" | "card" | "transfer" | "other")
                  }
                  className="w-full h-9 text-xs rounded-xl border border-admin-card-border bg-admin-card-bg px-3 font-medium text-admin-text focus:outline-none focus:ring-2 focus:ring-admin-brand"
                >
                  <option value="cash">Efectivo (Resta de la Gaveta de Caja)</option>
                  <option value="transfer">QR</option>
                  {(settings.enableCardPayment || refundMethod === "card") && (
                    <option value="card">Tarjeta</option>
                  )}
                  {(settings.enableOtherPayment || refundMethod === "other") && (
                    <option value="other">Otro método</option>
                  )}
                </select>
                <p className="text-[10px] text-slate-400">
                  {refundMethod === "cash"
                    ? "Se descontará del saldo esperado en gaveta para cuadre de arqueo."
                    : "No altera el saldo físico de efectivo en gaveta."}
                </p>
                {refundMethod === "cash" && !activeShift && (
                  <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    Para reintegrar en efectivo necesitas tener tu turno abierto en Cajas, o selecciona otro método de reintegro.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-admin-secondary">
                  Motivo de la Devolución *
                </label>
                <Input
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Ej. Talla incorrecta, producto fallado, cambio..."
                  className="h-9 text-xs rounded-xl bg-admin-raised border-admin-card-border"
                />
              </div>
            </div>

            {/* Doble Custodia: Validación de PIN de Supervisor */}
            <div className="p-3.5 rounded-xl bg-admin-brand-subtle border border-admin-brand-light space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-admin-brand-text">
                  <ShieldCheck className="h-4 w-4 text-admin-brand-text" />
                  <span>Autorización de Supervisor (PIN de Seguridad)</span>
                </div>
                <span className="text-xs font-semibold text-admin-brand-text">
                  Doble Custodia
                </span>
              </div>
              <p className="text-[11px] text-admin-brand-text">
                Para prevenir fraudes y cuadres inconsistentes, un Administrador o Supervisor debe ingresar su PIN (4 a 6 dígitos).
              </p>
              <div className="flex items-center gap-2 pt-1">
                <div className="relative flex-1">
                  <KeyRound className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <Input
                    type="password"
                    maxLength={6}
                    value={supervisorPin}
                    onChange={(e) => setSupervisorPin(e.target.value)}
                    placeholder="Ingresa PIN del supervisor (ej: 1234)..."
                    className="h-9 pl-8 text-xs font-mono tracking-widest rounded-xl bg-admin-card-bg border-admin-brand-light border-admin-brand text-admin-text"
                  />
                </div>
              </div>
            </div>

            {/* Total a reembolsar */}
            <div className="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block">Total a Reintegrar al Cliente:</span>
                <span className="text-xs text-amber-400 font-semibold">
                  {refundCalculation.itemsCount} artículo(s) seleccionado(s)
                </span>
              </div>
              <div className="text-right">
                <span className="text-lg font-semibold text-white">
                  {formatCurrency(refundCalculation.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmittingRefund}
              onClick={() => setRefundModalOpen(false)}
              className="text-xs h-9 rounded-xl border-slate-200"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSubmittingRefund || refundCalculation.itemsCount === 0 || (refundMethod === "cash" && !activeShift)}
              onClick={handleProcessRefund}
              className="text-xs h-9 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1.5 shadow-amber-600/20"
            >
              {isSubmittingRefund ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Validando y Procesando...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Autorizar y Emitir Vale</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =========================================================================
          8. MODAL DE VALE TÉRMICO DE DEVOLUCIÓN (80MM READY)
          ========================================================================= */}
      <Dialog open={refundReceiptOpen} onOpenChange={setRefundReceiptOpen}>
        <DialogContent className="sm:max-w-xs w-[calc(100vw-2rem)] p-0 rounded-xl bg-white text-slate-900 border border-slate-200 max-h-[88dvh] flex flex-col overflow-hidden print:max-h-none print:overflow-visible print:p-0 print:border-none print:shadow-none">
          <div className="thermal-scroll-area flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 print:overflow-visible print:p-0">
          <div id={refundReceiptOpen ? "thermal-refund-receipt" : undefined} className="space-y-3 font-mono text-xs">
            {/* Encabezado */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="text-base font-semibold tracking-tight uppercase break-words">
                {settings.storeName}
              </h2>
              {settings.storeAddress.trim() && (
                <p className="text-[10px] text-slate-500 mt-0.5 break-words">
                  {settings.storeAddress}
                </p>
              )}
              {settings.storePhone.trim() && (
                <p className="text-[10px] text-slate-500 break-words">
                  Tel: {settings.storePhone}
                </p>
              )}
              <div className="my-1 py-1 px-2 rounded bg-amber-50 text-amber-800 font-semibold text-[11px] text-center border border-amber-200">
                *** VALE DE DEVOLUCIÓN ***
              </div>
              <div className="mt-1 text-[11px] font-bold text-slate-800">
                Comprobante: <span>#{refundReceiptData?.refundNumber}</span>
              </div>
              <div className="text-[10px] text-slate-500">
                Ticket Original: <span>#{refundReceiptData?.saleNumber}</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Fecha: {refundReceiptData?.createdAt || "Hoy"}
              </p>
            </div>

            {/* Datos de auditoría */}
            <div className="space-y-0.5 text-[11px] text-slate-600 pb-2 border-b border-dashed border-slate-200">
              <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                <span className="shrink-0">Cliente:</span>
                <span className="font-bold text-slate-800 text-right break-words min-w-0">{refundReceiptData?.customerName}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                <span className="shrink-0">Autorizado por:</span>
                <span className="font-bold text-emerald-700 text-right break-words min-w-0">{refundReceiptData?.supervisorName} (Supervisor)</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                <span className="shrink-0">Atendido por:</span>
                <span className="font-bold text-slate-800 text-right break-words min-w-0">{refundReceiptData?.processedByName}</span>
              </div>
              <div className="pt-1 text-[10px] text-slate-500 break-words">
                <span>Motivo: </span>
                <span className="font-semibold text-slate-700 italic">{refundReceiptData?.reason}</span>
              </div>
            </div>

            {/* Artículos Devueltos */}
            <div className="space-y-1.5 py-1">
              <div className="flex justify-between gap-2 text-[10px] font-bold text-slate-400 uppercase">
                <span>Cant · Reingreso</span>
                <span className="shrink-0">Importe</span>
              </div>
              {refundReceiptData?.returnedItems.map((item, idx) => (
                <div key={idx} className="thermal-item flex justify-between gap-2 text-[11px] items-start">
                  <div className="min-w-0 flex-1 break-words leading-snug">
                    <span className="font-bold">{item.quantity}x</span> {item.name}
                  </div>
                  <span className="font-bold shrink-0 tabular-nums text-right">{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>

            {/* Liquidación de la Devolución */}
            <div className="pt-2 border-t border-dashed border-slate-300 space-y-1">
              <div className="flex justify-between gap-2 text-sm font-semibold text-slate-900 pt-1">
                <span>TOTAL DEVUELTO:</span>
                <span className="text-amber-700 tabular-nums shrink-0">{formatCurrency(refundReceiptData?.refundAmount)}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-slate-500 pt-1">
                <span>Método de Reintegro:</span>
                <span className="font-bold uppercase text-slate-700 text-right">
                  {refundReceiptData?.refundMethod === "cash"
                    ? "Efectivo (Gaveta)"
                    : refundReceiptData?.refundMethod === "card"
                    ? "Tarjeta"
                    : refundReceiptData?.refundMethod === "transfer"
                    ? "QR"
                    : "Otro método"}
                </span>
              </div>
            </div>

            {/* Pie del vale */}
            <div className="text-center text-[10px] text-slate-400 pt-3 border-t border-dashed border-slate-300 space-y-1">
              <p className="font-bold text-slate-700">MERCANCÍA REINGRESADA AL STOCK</p>
              <p>Comprobante oficial para efectos de garantía, cambio o cuadre de caja.</p>
            </div>
          </div>
          </div>

          <div className="shrink-0 flex items-center gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50/90 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefundReceiptOpen(false)}
              className="flex-1 text-xs h-9 rounded-xl border-slate-200"
            >
              Cerrar
            </Button>
            <Button
              size="sm"
              onClick={() => window.print()}
              className="flex-1 text-xs h-9 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1.5 shadow-amber-600/20"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir Vale</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
