"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  AlertTriangle,
  BarChart2,
  Building2,
  Calendar,
  DollarSign,
  FileSpreadsheet,
  Package,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { addBusinessDays, businessDate } from "@/lib/business-date";
import { formatCurrency } from "@/lib/currency";
import { csvCell } from "@/lib/sanitize";
import { useStoreSettings } from "@/context/store-settings-context";
import { cn } from "@/lib/utils";
import {
  getPurchaseReportAction,
  type PurchaseReportData,
} from "@/app/admin/actions/purchase-report";
import InformeComprasLoading from "./loading";

type PresetType = "week" | "month" | "last30" | "year" | "custom";
type ReportTab = "proveedores" | "devoluciones" | "productos" | "compras";

const MONTH_SHORT_LABELS = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
] as const;

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  qr: "QR Bancario",
  transfer: "Transferencia",
  card: "Tarjeta",
  other: "Otro medio",
};

export default function PurchaseReportPage() {
  const { settings } = useStoreSettings();
  const [preset, setPreset] = useState<PresetType>("month");
  const [startDate, setStartDate] = useState<string>(() => businessDate().slice(0, 8) + "01");
  const [endDate, setEndDate] = useState<string>(() => businessDate());

  const [reportData, setReportData] = useState<PurchaseReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ReportTab>("proveedores");

  const [returnsSearch, setReturnsSearch] = useState("");
  const [productsSearch, setProductsSearch] = useState("");
  const [purchasesSearch, setPurchasesSearch] = useState("");
  const [purchasesMethodFilter, setPurchasesMethodFilter] = useState("all");

  const PAGE_SIZE = 15;
  const [suppliersPage, setSuppliersPage] = useState(1);
  const [returnsPage, setReturnsPage] = useState(1);
  const [productsPage, setProductsPage] = useState(1);
  const [purchasesPage, setPurchasesPage] = useState(1);

  const loadReport = useCallback(async (start: string, end: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await getPurchaseReportAction(start, end);
      if (res.success && res.data) {
        setReportData(res.data);
      } else {
        const msg = res.error || "No se pudo cargar el reporte de compras y devoluciones.";
        setReportData(null);
        setLoadError(msg);
        toast.error(msg);
      }
    } catch {
      const msg = "Error al conectar con la base de datos.";
      setReportData(null);
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getPurchaseReportAction(startDate, endDate);
        if (cancelled) return;
        if (res.success && res.data) {
          setReportData(res.data);
          setLoadError(null);
        } else {
          const msg = res.error || "No se pudo cargar el reporte de compras y devoluciones.";
          setReportData(null);
          setLoadError(msg);
          toast.error(msg);
        }
      } catch {
        if (!cancelled) {
          const msg = "Error al conectar con la base de datos.";
          setReportData(null);
          setLoadError(msg);
          toast.error(msg);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [startDate, endDate]);

  const applyDateRange = (s: string, e: string) => {
    setSuppliersPage(1);
    setReturnsPage(1);
    setProductsPage(1);
    setPurchasesPage(1);
    if (s !== startDate || e !== endDate) {
      setIsLoading(true);
      setLoadError(null);
      setStartDate(s);
      setEndDate(e);
    } else {
      void loadReport(s, e);
    }
  };

  const handlePresetChange = (type: PresetType) => {
    setPreset(type);
    const now = new Date();
    const e = businessDate(now);
    let s = "";
    if (type === "week") {
      s = businessDate(addBusinessDays(now, -6));
    } else if (type === "month") {
      s = e.slice(0, 7) + "-01";
    } else if (type === "last30") {
      s = businessDate(addBusinessDays(now, -29));
    } else if (type === "year") {
      s = e.slice(0, 4) + "-01-01";
    } else {
      return;
    }

    applyDateRange(s, e);
  };

  const filteredReturns = useMemo(() => {
    if (!reportData) return [];
    const q = returnsSearch.toLowerCase().trim();
    if (!q) return reportData.returns;
    return reportData.returns.filter(
      (r) =>
        r.supplierName.toLowerCase().includes(q) ||
        r.purchaseNumber.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        (r.creditNoteReference && r.creditNoteReference.toLowerCase().includes(q)) ||
        r.items.some((item) => item.productName.toLowerCase().includes(q))
    );
  }, [reportData, returnsSearch]);

  const filteredProducts = useMemo(() => {
    if (!reportData) return [];
    const q = productsSearch.toLowerCase().trim();
    if (!q) return reportData.products;
    return reportData.products.filter(
      (p) =>
        p.productName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q))
    );
  }, [reportData, productsSearch]);

  const filteredPurchases = useMemo(() => {
    if (!reportData) return [];
    const q = purchasesSearch.toLowerCase().trim();
    return reportData.purchases.filter((p) => {
      const matchQ =
        !q ||
        p.purchaseNumber.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q) ||
        p.userName.toLowerCase().includes(q) ||
        (p.invoiceNumber && p.invoiceNumber.toLowerCase().includes(q));
      const matchMethod =
        purchasesMethodFilter === "all" || p.paymentMethod === purchasesMethodFilter;
      return matchQ && matchMethod;
    });
  }, [reportData, purchasesSearch, purchasesMethodFilter]);

  const totalSuppliersPages = Math.max(
    1,
    Math.ceil((reportData?.suppliers.length || 0) / PAGE_SIZE)
  );
  const safeSuppliersPage = Math.min(suppliersPage, totalSuppliersPages);
  const paginatedSuppliers = useMemo(
    () =>
      (reportData?.suppliers ?? []).slice(
        (safeSuppliersPage - 1) * PAGE_SIZE,
        safeSuppliersPage * PAGE_SIZE
      ),
    [reportData, safeSuppliersPage]
  );

  const totalReturnsPages = Math.ceil(filteredReturns.length / PAGE_SIZE) || 1;
  const paginatedReturns = useMemo(
    () => filteredReturns.slice((returnsPage - 1) * PAGE_SIZE, returnsPage * PAGE_SIZE),
    [filteredReturns, returnsPage]
  );

  const totalProductsPages = Math.ceil(filteredProducts.length / PAGE_SIZE) || 1;
  const paginatedProducts = useMemo(
    () => filteredProducts.slice((productsPage - 1) * PAGE_SIZE, productsPage * PAGE_SIZE),
    [filteredProducts, productsPage]
  );

  const totalPurchasesPages = Math.ceil(filteredPurchases.length / PAGE_SIZE) || 1;
  const paginatedPurchases = useMemo(
    () => filteredPurchases.slice((purchasesPage - 1) * PAGE_SIZE, purchasesPage * PAGE_SIZE),
    [filteredPurchases, purchasesPage]
  );

  const daysInRange = reportData?.dailyTrend.length ?? 0;
  const chartMode: "daily" | "monthly" | "hidden" =
    daysInRange === 0 || daysInRange > 366
      ? "hidden"
      : preset === "year" || daysInRange > 60
      ? "monthly"
      : "daily";

  const chartBars = useMemo(() => {
    if (!reportData || chartMode === "hidden") return [];

    if (chartMode === "daily") {
      return reportData.dailyTrend.map((d) => ({
        key: d.date,
        label: d.formattedDate,
        amount: d.grossPurchases,
      }));
    }

    const monthlyMap = new Map<string, number>();
    for (const d of reportData.dailyTrend) {
      const monthKey = d.date.slice(0, 7);
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) ?? 0) + d.grossPurchases);
    }

    if (monthlyMap.size > 12) return [];

    const spansMultipleYears =
      reportData.startDate.slice(0, 4) !== reportData.endDate.slice(0, 4);

    return Array.from(monthlyMap.entries()).map(([monthKey, total]) => {
      const [yearStr, monthStr] = monthKey.split("-");
      const monthName = MONTH_SHORT_LABELS[Number(monthStr) - 1] ?? monthStr;
      return {
        key: monthKey,
        label: spansMultipleYears ? `${monthName} ${yearStr.slice(2)}` : monthName,
        amount: Number(total.toFixed(2)),
      };
    });
  }, [reportData, chartMode]);

  const maxChartAmount = useMemo(() => {
    const max = Math.max(...chartBars.map((b) => b.amount), 0);
    return max > 0 ? max : 1;
  }, [chartBars]);

  const accountingSummary = reportData
    ? [
        { label: "Compras recibidas", amount: reportData.summary.grossPurchasesAmount },
        {
          label: "Mercadería devuelta a proveedores",
          amount: -reportData.summary.returnedMerchandiseAmount,
        },
        {
          label: "Reembolso de proveedores (devuelto / nota de crédito)",
          amount: -reportData.summary.creditedAmount,
        },
        {
          label: "Penalidades (diferencia no devuelta)",
          amount: reportData.summary.supplierPenalties,
        },
        {
          label: "Inversión neta real (compras − reembolsos)",
          amount: reportData.summary.netInvestment,
        },
      ]
    : [];

  const handleExportCsv = () => {
    if (!reportData) return;
    try {
      let csv = "\uFEFF";
      csv += `${csvCell(`COMPRAS Y DEVOLUCIONES - ${settings.storeName.toUpperCase()} (${reportData.startDate} al ${reportData.endDate})`)}\n\n`;

      csv += `RESUMEN DEL PERIODO\n`;
      csv += `Compras recibidas;${csvCell(formatCurrency(reportData.summary.grossPurchasesAmount))}\n`;
      csv += `Mercaderia devuelta;${csvCell(formatCurrency(reportData.summary.returnedMerchandiseAmount))}\n`;
      csv += `Reembolso de proveedores;${csvCell(formatCurrency(reportData.summary.creditedAmount))}\n`;
      csv += `Penalidades de proveedores;${csvCell(formatCurrency(reportData.summary.supplierPenalties))}\n`;
      csv += `Inversion neta real;${csvCell(formatCurrency(reportData.summary.netInvestment))}\n`;
      csv += `Compras recibidas (ordenes);${csvCell(reportData.summary.purchasesCount)}\n`;
      csv += `Devoluciones registradas;${csvCell(reportData.summary.returnsCount)}\n`;
      csv += `Unidades recibidas;${csvCell(reportData.summary.unitsReceived)}\n`;
      csv += `Unidades devueltas;${csvCell(reportData.summary.unitsReturned)}\n`;
      csv += `Unidades netas;${csvCell(reportData.summary.netUnits)}\n\n`;

      csv += `COMPRAS POR PROVEEDOR\n`;
      csv += `Proveedor;Compras;Unidades recibidas;Compras recibidas;Devoluciones;Unidades devueltas;Reembolsado;Penalidades;Inversion neta;% Participacion\n`;
      reportData.suppliers.forEach((s) => {
        csv +=
          [
            s.supplierName,
            s.receiptsCount,
            s.unitsReceived,
            s.grossAmount.toFixed(2),
            s.returnsCount,
            s.unitsReturned,
            s.creditedAmount.toFixed(2),
            s.penaltyAmount.toFixed(2),
            s.netAmount.toFixed(2),
            `${s.sharePercent.toFixed(1)}%`,
          ]
            .map(csvCell)
            .join(";") + "\n";
      });
      csv += `\n`;

      csv += `DEVOLUCIONES A PROVEEDORES\n`;
      csv += `Fecha;Hora;Proveedor;Compra;Motivo;Nota de credito;Articulos;Unidades;Mercaderia;Reembolsado;Penalidad;Registrado por\n`;
      reportData.returns.forEach((r) => {
        const itemsText = r.items.map((i) => `${i.quantity}x ${i.productName}`).join(" | ");
        csv +=
          [
            r.date,
            r.time,
            r.supplierName,
            r.purchaseNumber,
            r.reason,
            r.creditNoteReference || "Sin referencia",
            itemsText,
            r.unitsReturned,
            r.expectedAmount.toFixed(2),
            r.creditedAmount.toFixed(2),
            r.penaltyAmount.toFixed(2),
            r.userName,
          ]
            .map(csvCell)
            .join(";") + "\n";
      });
      csv += `\n`;

      csv += `PRODUCTOS COMPRADOS\n`;
      csv += `Producto;SKU;Categoria;Recibidas;Devueltas;Netas;Costo promedio;Compras recibidas;Devuelto;Inversion neta\n`;
      reportData.products.forEach((p) => {
        csv +=
          [
            p.productName,
            p.sku || "N/A",
            p.categoryName,
            p.unitsReceived,
            p.unitsReturned,
            p.netUnits,
            p.averageUnitCost.toFixed(2),
            p.grossAmount.toFixed(2),
            p.returnedAmount.toFixed(2),
            p.netAmount.toFixed(2),
          ]
            .map(csvCell)
            .join(";") + "\n";
      });
      csv += `\n`;

      csv += `DETALLE DE COMPRAS RECIBIDAS\n`;
      csv += `Orden;Factura;Fecha recepcion;Hora;Proveedor;Registrado por;Metodo;Unidades;Total recibido\n`;
      reportData.purchases.forEach((p) => {
        csv +=
          [
            p.purchaseNumber,
            p.invoiceNumber || "S/F",
            p.receivedDate,
            p.receivedTime,
            p.supplierName,
            p.userName,
            PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod,
            p.units,
            p.totalAmount.toFixed(2),
          ]
            .map(csvCell)
            .join(";") + "\n";
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `Compras_y_devoluciones_${reportData.startDate}_al_${reportData.endDate}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Archivo Excel/CSV exportado exitosamente.");
    } catch {
      toast.error("Error al exportar los datos.");
    }
  };

  if (isLoading) {
    return <InformeComprasLoading />;
  }

  const hasCardPayments =
    (reportData?.payments.cardAmount ?? 0) !== 0 ||
    (reportData?.payments.cardCount ?? 0) > 0;
  const hasOtherPayments =
    (reportData?.payments.otherAmount ?? 0) !== 0 ||
    (reportData?.payments.otherCount ?? 0) > 0;
  const creditRecoveryPercent =
    reportData && reportData.summary.returnedMerchandiseAmount > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (reportData.summary.creditedAmount /
              reportData.summary.returnedMerchandiseAmount) *
              100
          )
        )
      : 100;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* 1. HEADER CON SELECTOR DE RANGO */}
      <div className="admin-page-header flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-2 border-b border-admin-card-border">
        <div>
          <h1 className="admin-page-title">Compras y devoluciones</h1>
          <p className="admin-page-description">
            Compras por fecha de recepción y devoluciones por fecha de registro.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="admin-segments">
            <button
              type="button"
              onClick={() => handlePresetChange("week")}
              aria-pressed={preset === "week"}
              className="admin-segment"
            >
              Semana
            </button>
            <button
              type="button"
              onClick={() => handlePresetChange("month")}
              aria-pressed={preset === "month"}
              className="admin-segment"
            >
              Este Mes
            </button>
            <button
              type="button"
              onClick={() => handlePresetChange("last30")}
              aria-pressed={preset === "last30"}
              className="admin-segment"
            >
              30 Días
            </button>
            <button
              type="button"
              onClick={() => handlePresetChange("year")}
              aria-pressed={preset === "year"}
              className="admin-segment"
            >
              Año
            </button>
          </div>

          <div className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 rounded-xl border border-admin-card-border bg-admin-card-bg px-2.5 py-1 text-xs sm:flex sm:w-auto [&_input]:min-w-0 [&_input]:min-h-8">
            <span className="text-[10px] font-bold text-admin-muted uppercase">Del:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPreset("custom");
                applyDateRange(e.target.value, endDate);
              }}
              className="font-bold text-admin-text bg-transparent border-none p-0 focus:outline-none cursor-pointer"
            />
            <span className="text-[10px] font-bold text-admin-muted uppercase ml-1">Al:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPreset("custom");
                applyDateRange(startDate, e.target.value);
              }}
              className="font-bold text-admin-text bg-transparent border-none p-0 focus:outline-none cursor-pointer"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loadReport(startDate, endDate)}
            disabled={isLoading}
            className="h-9 px-2.5 rounded-xl border-admin-card-border"
            title="Refrescar datos"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          </Button>

          <Button
            size="sm"
            onClick={handleExportCsv}
            disabled={!reportData || isLoading}
            className="h-9 rounded-xl text-xs font-bold gap-1.5 bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Exportar Excel</span>
          </Button>
        </div>
      </div>

      {loadError && !isLoading && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadReport(startDate, endDate)}
            className="h-8 rounded-lg text-xs font-bold gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-200 cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reintentar</span>
          </Button>
        </div>
      )}

      {reportData && (
        <>
          {/* 2. TARJETAS KPI DEL PERIODO */}
          <div className="admin-kpi-grid">
            {/* Card 1: Inversión Neta Real */}
            <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  Inversión Neta Real
                </span>
                <div className="h-8 w-8 rounded-xl bg-admin-brand-subtle text-admin-brand-text flex items-center justify-center">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-semibold text-admin-text">
                  {formatCurrency(reportData.summary.netInvestment)}
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-admin-card-border space-y-1 text-[11px] text-admin-muted">
                <div className="flex items-center justify-between">
                  <span>Compras recibidas:</span>
                  <span className="font-bold text-admin-secondary">
                    {formatCurrency(reportData.summary.grossPurchasesAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Mercadería conservada:</span>
                  <span className="font-bold">
                    {formatCurrency(reportData.summary.netMerchandiseInvestment)}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Reembolso de Proveedores por Devoluciones */}
            <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  Reembolso de Proveedores
                </span>
                <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <RotateCcw className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={cn(
                    "text-2xl font-semibold",
                    reportData.summary.creditedAmount > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-admin-text"
                  )}
                >
                  {formatCurrency(reportData.summary.creditedAmount)}
                </span>
                <span className="text-xs text-admin-muted">
                  ({reportData.summary.returnsCount}{" "}
                  {reportData.summary.returnsCount === 1 ? "devolución" : "devoluciones"})
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-admin-card-border space-y-1 text-[11px] text-admin-muted">
                <div className="flex items-center justify-between">
                  <span>Mercadería devuelta:</span>
                  <span className="font-bold text-admin-secondary">
                    {formatCurrency(reportData.summary.returnedMerchandiseAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Unidades devueltas:</span>
                  <span className="font-bold">
                    {reportData.summary.unitsReturned.toLocaleString("es-BO")} u.
                  </span>
                </div>
              </div>
            </div>

            {/* Card 3: Penalidades de Proveedores */}
            <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  Penalidades de Proveedores
                </span>
                <div className="h-8 w-8 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={cn(
                    "text-2xl font-semibold",
                    reportData.summary.supplierPenalties > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-admin-text"
                  )}
                >
                  {formatCurrency(reportData.summary.supplierPenalties)}
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-admin-card-border flex items-center justify-between text-[11px] text-admin-muted">
                {reportData.summary.returnedMerchandiseAmount > 0 ? (
                  <>
                    <span>Reembolsado:</span>
                    <span className="font-bold text-admin-secondary">
                      {creditRecoveryPercent.toFixed(1)}%
                    </span>
                  </>
                ) : (
                  <span>Sin descuentos en devoluciones</span>
                )}
              </div>
            </div>

            {/* Card 4: Volumen y Medios de Pago */}
            <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  Volumen y Medios de Pago
                </span>
                <div className="h-8 w-8 rounded-xl bg-admin-brand-subtle text-admin-brand-text flex items-center justify-center">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-admin-text">
                  {reportData.summary.purchasesCount}
                </span>
                <span className="text-xs text-admin-muted">
                  compras · {reportData.summary.netUnits.toLocaleString("es-BO")} u. netas
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs">
                {[
                  {
                    label: "Efectivo",
                    count: reportData.payments.cashCount,
                    amount: reportData.payments.cashAmount,
                    activeClass: "text-admin-text",
                  },
                  {
                    label: "QR",
                    count: reportData.payments.qrCount,
                    amount: reportData.payments.qrAmount,
                    activeClass: "text-admin-brand-text",
                  },
                  {
                    label: "Transferencia",
                    count: reportData.payments.transferCount,
                    amount: reportData.payments.transferAmount,
                    activeClass: "text-admin-text",
                  },
                ].map((method) => (
                  <div key={method.label} className="flex justify-between">
                    <span className="text-admin-muted">
                      {method.label} ({method.count}):
                    </span>
                    <span
                      className={cn(
                        "font-semibold",
                        method.count > 0 ? method.activeClass : "text-admin-muted"
                      )}
                    >
                      {formatCurrency(method.amount)}
                    </span>
                  </div>
                ))}
                {hasCardPayments && (
                  <div className="flex justify-between">
                    <span className="text-admin-muted">
                      Tarjeta ({reportData.payments.cardCount}):
                    </span>
                    <span className="font-semibold text-admin-text">
                      {formatCurrency(reportData.payments.cardAmount)}
                    </span>
                  </div>
                )}
                {hasOtherPayments && (
                  <div className="flex justify-between">
                    <span className="text-admin-muted">
                      Otros ({reportData.payments.otherCount}):
                    </span>
                    <span className="font-semibold text-admin-text">
                      {formatCurrency(reportData.payments.otherAmount)}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-2 pt-2 border-t border-admin-card-border flex items-center justify-between text-[11px] text-admin-muted">
                <span>Proveedores activos en período:</span>
                <span className="font-bold text-admin-secondary">
                  {reportData.summary.suppliersCount}
                </span>
              </div>
            </div>
          </div>

          {/* 3. GRÁFICO DE BARRAS (DIARIO / MENSUAL / OCULTO > 1 AÑO) */}
          {chartMode !== "hidden" && chartBars.length > 0 && (
            <div className="p-5 admin-panel space-y-3">
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-sm text-admin-text flex items-center gap-2">
                    <BarChart2 className="h-4 w-4 text-admin-brand-text" />
                    {chartMode === "monthly"
                      ? "Tendencia Mensual de Compras Recibidas"
                      : "Tendencia Diaria de Compras Recibidas"}
                  </h3>
                  <p className="text-xs text-admin-muted">
                    {chartMode === "monthly"
                      ? `Ingresos de mercadería mes por mes en ${reportData.periodLabel}`
                      : `Ingresos de mercadería día por día en ${reportData.periodLabel}`}
                  </p>
                </div>
                <span className="text-xs text-admin-muted font-mono">
                  Pico Máximo: <strong>{formatCurrency(maxChartAmount)}</strong>
                </span>
              </div>

              <div className="pt-4 flex items-end gap-1.5 sm:gap-2 h-44 overflow-x-auto pb-2">
                {chartBars.map((item) => {
                  const heightPercent = Math.max(
                    4,
                    Math.min(100, Math.round((item.amount / maxChartAmount) * 100))
                  );

                  return (
                    <div
                      key={item.key}
                      className={cn(
                        "flex-1 flex flex-col items-center gap-1 group",
                        chartMode === "monthly"
                          ? "min-w-[44px] max-w-[72px]"
                          : "min-w-[28px] max-w-[50px]"
                      )}
                    >
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold bg-slate-900 text-white py-0.5 px-1.5 rounded pointer-events-none whitespace-nowrap mb-1">
                        {formatCurrency(item.amount)}
                      </div>

                      <div className="w-full bg-admin-raised rounded-t-lg h-28 flex items-end overflow-hidden">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={cn(
                            "w-full rounded-t-md transition-all duration-300 group-hover:brightness-110",
                            item.amount > 0 ? "admin-chart-bar" : "bg-transparent"
                          )}
                        />
                      </div>

                      <span className="text-[10px] text-admin-muted font-bold truncate">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. PESTAÑAS DE ANÁLISIS DETALLADO */}
          <div className="space-y-4">
            <div className="admin-segments max-sm:grid! max-sm:w-full max-sm:grid-cols-2 max-sm:items-stretch! max-sm:[&_button]:min-h-11 max-sm:[&_button]:px-2! max-sm:[&_button]:text-left max-sm:[&_svg]:shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("proveedores")}
                aria-pressed={activeTab === "proveedores"}
                className="admin-segment"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>Por Proveedor ({reportData.suppliers.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("devoluciones")}
                aria-pressed={activeTab === "devoluciones"}
                className="admin-segment"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Devoluciones ({reportData.returns.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("productos")}
                aria-pressed={activeTab === "productos"}
                className="admin-segment"
              >
                <Package className="h-3.5 w-3.5" />
                <span>Productos Comprados ({reportData.products.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("compras")}
                aria-pressed={activeTab === "compras"}
                className="admin-segment"
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>Detalle de Compras ({reportData.purchases.length})</span>
              </button>
            </div>

            {/* TAB 1: COMPRAS Y DEVOLUCIONES POR PROVEEDOR */}
            {activeTab === "proveedores" && (
              <div className="admin-panel overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Proveedor</th>
                        <th className="py-3 px-4 text-center">Compras</th>
                        <th className="py-3 px-4 text-center">Unidades</th>
                        <th className="py-3 px-4 text-right">Compras Recibidas</th>
                        <th className="py-3 px-4 text-right">Reembolsado</th>
                        <th className="py-3 px-4 text-right">Penalidades</th>
                        <th className="py-3 px-4 text-right">Inversión Neta</th>
                        <th className="py-3 px-4 text-right">Participación</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paginatedSuppliers.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-8 text-admin-muted">
                            Sin compras ni devoluciones registradas en este período.
                          </td>
                        </tr>
                      ) : (
                        paginatedSuppliers.map((s) => (
                          <tr
                            key={s.supplierId}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="py-3 px-4 font-bold text-admin-text">
                              {s.supplierName}
                              {s.returnsCount > 0 && (
                                <span className="block text-[10px] font-normal text-admin-muted">
                                  {s.returnsCount}{" "}
                                  {s.returnsCount === 1 ? "devolución" : "devoluciones"} (
                                  {s.unitsReturned} u.)
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center font-bold">{s.receiptsCount}</td>
                            <td className="py-3 px-4 text-center">
                              <span className="font-semibold text-admin-text">
                                {s.unitsReceived}
                              </span>
                              {s.unitsReturned > 0 && (
                                <span className="text-[10px] text-amber-600 ml-1">
                                  (-{s.unitsReturned})
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right text-admin-secondary">
                              {formatCurrency(s.grossAmount)}
                            </td>
                            <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
                              {s.creditedAmount > 0
                                ? `-${formatCurrency(s.creditedAmount)}`
                                : formatCurrency(0)}
                            </td>
                            <td className="py-3 px-4 text-right text-amber-600 dark:text-amber-400 font-semibold">
                              {formatCurrency(s.penaltyAmount)}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-admin-text">
                              {formatCurrency(s.netAmount)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-2 justify-end">
                                <div className="w-16 h-1.5 bg-admin-raised rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-admin-brand rounded-full"
                                    style={{
                                      width: `${Math.min(100, Math.max(0, s.sharePercent))}%`,
                                    }}
                                  />
                                </div>
                                <span className="font-mono text-[11px] font-bold text-admin-muted w-11 text-right">
                                  {s.sharePercent.toFixed(1)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={safeSuppliersPage}
                  totalPages={totalSuppliersPages}
                  totalItems={reportData.suppliers.length}
                  pageSize={PAGE_SIZE}
                  itemName="proveedores"
                  onPageChange={setSuppliersPage}
                />
              </div>
            )}

            {/* TAB 2: DEVOLUCIONES A PROVEEDORES */}
            {activeTab === "devoluciones" && (
              <div className="admin-panel overflow-hidden space-y-3">
                <div className="p-4 border-b border-admin-card-border flex items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-admin-muted" />
                    <Input
                      value={returnsSearch}
                      onChange={(e) => {
                        setReturnsSearch(e.target.value);
                        setReturnsPage(1);
                      }}
                      placeholder="Buscar proveedor, compra, motivo, nota o producto..."
                      className="h-9 pl-8 text-xs rounded-xl bg-admin-raised border-slate-200"
                    />
                  </div>
                  <span className="text-xs text-admin-muted font-medium">
                    {filteredReturns.length} registros
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Fecha</th>
                        <th className="py-3 px-4">Proveedor y Compra</th>
                        <th className="py-3 px-4">Artículos Devueltos</th>
                        <th className="py-3 px-4">Motivo / Nota de Crédito</th>
                        <th className="py-3 px-4 text-right">Mercadería</th>
                        <th className="py-3 px-4 text-right">Reembolsado</th>
                        <th className="py-3 px-4 text-right">Penalidad</th>
                        <th className="py-3 px-4">Operador</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paginatedReturns.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-8 text-admin-muted">
                            Sin devoluciones registradas en este período.
                          </td>
                        </tr>
                      ) : (
                        paginatedReturns.map((r) => (
                          <tr
                            key={r.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors align-top"
                          >
                            <td className="py-3 px-4 whitespace-nowrap text-admin-muted">
                              <span className="font-semibold text-admin-text">{r.date}</span>
                              <span className="block text-[10px]">{r.time}</span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-bold text-admin-text">{r.supplierName}</span>
                              <span className="block font-mono text-[10px] text-admin-brand-text">
                                {r.purchaseNumber}
                              </span>
                            </td>
                            <td className="py-3 px-4 space-y-0.5">
                              {r.items.map((item) => (
                                <div key={item.id}>
                                  <span className="font-bold">{item.quantity} ×</span>{" "}
                                  <span>{item.productName}</span>
                                </div>
                              ))}
                            </td>
                            <td className="py-3 px-4 max-w-[240px]">
                              <p className="font-medium text-admin-text">{r.reason}</p>
                              <span className="block text-[10px] text-admin-muted mt-0.5">
                                NC: {r.creditNoteReference || "Sin referencia"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap text-admin-secondary">
                              {formatCurrency(r.expectedAmount)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(r.creditedAmount)}
                            </td>
                            <td
                              className={cn(
                                "py-3 px-4 text-right whitespace-nowrap font-bold",
                                r.penaltyAmount > 0
                                  ? "text-amber-600 dark:text-amber-400"
                                  : "text-admin-muted"
                              )}
                            >
                              {formatCurrency(r.penaltyAmount)}
                            </td>
                            <td className="py-3 px-4 text-admin-muted">{r.userName}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={returnsPage}
                  totalPages={totalReturnsPages}
                  totalItems={filteredReturns.length}
                  pageSize={PAGE_SIZE}
                  itemName="devoluciones"
                  onPageChange={setReturnsPage}
                />
              </div>
            )}

            {/* TAB 3: PRODUCTOS COMPRADOS */}
            {activeTab === "productos" && (
              <div className="admin-panel overflow-hidden space-y-3">
                <div className="p-4 border-b border-admin-card-border flex items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-admin-muted" />
                    <Input
                      value={productsSearch}
                      onChange={(e) => {
                        setProductsSearch(e.target.value);
                        setProductsPage(1);
                      }}
                      placeholder="Buscar producto, SKU o categoría..."
                      className="h-9 pl-8 text-xs rounded-xl bg-admin-raised border-slate-200"
                    />
                  </div>
                  <span className="text-xs text-admin-muted font-medium">
                    {filteredProducts.length} productos
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Producto</th>
                        <th className="py-3 px-4">Categoría</th>
                        <th className="py-3 px-4 text-center">Recibidas</th>
                        <th className="py-3 px-4 text-center">Devueltas</th>
                        <th className="py-3 px-4 text-center">Netas</th>
                        <th className="py-3 px-4 text-right">Costo Prom.</th>
                        <th className="py-3 px-4 text-right">Inversión Neta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paginatedProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-8 text-admin-muted">
                            No se encontraron productos en el rango seleccionado.
                          </td>
                        </tr>
                      ) : (
                        paginatedProducts.map((p) => (
                          <tr
                            key={p.productId}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="py-3 px-4 font-bold text-admin-text">
                              {p.productName}
                              {p.sku && (
                                <span className="block text-[10px] font-mono text-admin-muted font-normal">
                                  SKU: {p.sku}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-admin-muted">{p.categoryName}</td>
                            <td className="py-3 px-4 text-center font-bold">
                              {p.unitsReceived}
                            </td>
                            <td className="py-3 px-4 text-center text-amber-600 font-semibold">
                              {p.unitsReturned > 0 ? `-${p.unitsReturned}` : 0}
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-admin-brand-text">
                              {p.netUnits}
                            </td>
                            <td className="py-3 px-4 text-right text-admin-muted">
                              {formatCurrency(p.averageUnitCost)}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-admin-text">
                              {formatCurrency(p.netAmount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={productsPage}
                  totalPages={totalProductsPages}
                  totalItems={filteredProducts.length}
                  pageSize={PAGE_SIZE}
                  itemName="productos"
                  onPageChange={setProductsPage}
                />
              </div>
            )}

            {/* TAB 4: DETALLE DE COMPRAS RECIBIDAS */}
            {activeTab === "compras" && (
              <div className="admin-panel overflow-hidden space-y-3">
                <div className="p-4 border-b border-admin-card-border flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-admin-muted" />
                    <Input
                      value={purchasesSearch}
                      onChange={(e) => {
                        setPurchasesSearch(e.target.value);
                        setPurchasesPage(1);
                      }}
                      placeholder="Buscar orden, factura, proveedor u operador..."
                      className="h-9 pl-8 text-xs rounded-xl bg-admin-raised border-slate-200"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={purchasesMethodFilter}
                      onChange={(e) => {
                        setPurchasesMethodFilter(e.target.value);
                        setPurchasesPage(1);
                      }}
                      className="h-9 px-3 text-xs rounded-xl bg-admin-raised border border-slate-200 font-medium text-slate-700"
                    >
                      <option value="all">Todos los Métodos</option>
                      <option value="cash">Efectivo</option>
                      <option value="qr">QR Bancario</option>
                      <option value="transfer">Transferencia</option>
                      {(hasCardPayments || purchasesMethodFilter === "card") && (
                        <option value="card">Tarjeta</option>
                      )}
                      <option value="other">Otro medio</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Orden / Factura</th>
                        <th className="py-3 px-4">Fecha Recepción</th>
                        <th className="py-3 px-4">Proveedor</th>
                        <th className="py-3 px-4">Registrado por</th>
                        <th className="py-3 px-4">Método</th>
                        <th className="py-3 px-4 text-center">Unidades</th>
                        <th className="py-3 px-4 text-right">Total Recibido</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {paginatedPurchases.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-8 text-admin-muted">
                            No se encontraron compras recibidas con los filtros aplicados.
                          </td>
                        </tr>
                      ) : (
                        paginatedPurchases.map((p) => (
                          <tr
                            key={p.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <span className="font-mono font-bold text-admin-brand-text">
                                {p.purchaseNumber}
                              </span>
                              <span className="block text-[10px] text-admin-muted">
                                {p.invoiceNumber ? `Fact: ${p.invoiceNumber}` : "Sin factura"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-admin-muted whitespace-nowrap">
                              <span className="font-medium text-admin-text">
                                {p.receivedDate}
                              </span>
                              <span className="block text-[10px]">{p.receivedTime}</span>
                            </td>
                            <td className="py-3 px-4 font-bold text-admin-text">
                              {p.supplierName}
                            </td>
                            <td className="py-3 px-4 text-admin-muted">{p.userName}</td>
                            <td className="py-3 px-4 font-medium">
                              {PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod}
                            </td>
                            <td className="py-3 px-4 text-center font-bold">{p.units}</td>
                            <td className="py-3 px-4 text-right font-bold text-admin-text">
                              {formatCurrency(p.totalAmount)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <PaginationBar
                  currentPage={purchasesPage}
                  totalPages={totalPurchasesPages}
                  totalItems={filteredPurchases.length}
                  pageSize={PAGE_SIZE}
                  itemName="compras"
                  onPageChange={setPurchasesPage}
                />
              </div>
            )}
          </div>

          {/* 5. RESUMEN CONTABLE DEL PERÍODO */}
          <section className="admin-panel p-5" aria-labelledby="purchase-period-summary-title">
            <h2
              id="purchase-period-summary-title"
              className="font-semibold text-admin-text flex items-center gap-2"
            >
              <Calendar className="h-4 w-4 text-admin-brand-text" />
              <span>Resumen contable del período</span>
            </h2>
            <dl className="mt-3 divide-y divide-admin-card-border">
              {accountingSummary.map((row) => (
                <div
                  key={row.label}
                  className="flex justify-between gap-4 py-2 text-sm last:font-bold"
                >
                  <dt>{row.label}</dt>
                  <dd className="tabular-nums">{formatCurrency(row.amount || 0)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
  );
}
