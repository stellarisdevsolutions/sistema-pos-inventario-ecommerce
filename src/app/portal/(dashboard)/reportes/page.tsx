"use client";

import { addBusinessDays, businessDate } from "@/lib/business-date";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import {
  BarChart3,
  Calendar,
  DollarSign,
  TrendingUp,
  Receipt,
  RotateCcw,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Building2,
  RefreshCw,
  Search,
  Package,
  ArrowRight,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/currency";
import { csvCell } from "@/lib/sanitize";
import { useStoreSettings } from "@/context/store-settings-context";
import { PaginationBar } from "@/components/ui/pagination-bar";
import ReportesLoading from "./loading";
import {
  getReporteZAction,
  type ReporteZData,
} from "@/app/admin/actions/reports";

export default function ReportesPage() {
  const { settings } = useStoreSettings();
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return businessDate();
  });
  const [reportData, setReportData] = useState<ReporteZData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"resumen" | "turnos" | "productos" | "devoluciones" | "ventas">("resumen");

  // Buscador para detalle de ventas
  const [salesSearch, setSalesSearch] = useState("");
  const [salesFilterMethod, setSalesFilterMethod] = useState("all");

  // Modal de Reporte Z Térmico 80mm
  const [thermalModalOpen, setThermalModalOpen] = useState(false);

  const loadReport = useCallback(async (dateStr?: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const targetDate = dateStr || selectedDate;
      const res = await getReporteZAction(targetDate);
      if (res.success && res.data) {
        setReportData(res.data);
      } else {
        const msg = res.error || "No se pudo cargar las ventas del día.";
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
  }, [selectedDate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getReporteZAction(selectedDate);
        if (cancelled) return;
        if (res.success && res.data) {
          setReportData(res.data);
          setLoadError(null);
        } else {
          const msg = res.error || "No se pudo cargar las ventas del día.";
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
  }, [selectedDate]);

  // Paginación de 15 filas por página
  const PAGE_SIZE = 15;
  const [productsPage, setProductsPage] = useState(1);
  const [salesPage, setSalesPage] = useState(1);
  const [returnsPage, setReturnsPage] = useState(1);

  const selectReportDate = (nextDate: string) => {
    setProductsPage(1);
    setSalesPage(1);
    setReturnsPage(1);
    if (nextDate !== selectedDate) {
      setIsLoading(true);
      setLoadError(null);
      setSelectedDate(nextDate);
    } else {
      void loadReport(nextDate);
    }
  };

  // Accesos rápidos de fecha
  const setQuickDate = (type: "today" | "yesterday") => {
    selectReportDate(businessDate(addBusinessDays(new Date(), type === "yesterday" ? -1 : 0)));
  };

  // Filtrado de ventas en la pestaña de detalle
  const filteredSales = useMemo(() => {
    if (!reportData) return [];
    const q = salesSearch.toLowerCase().trim();
    return reportData.sales.filter((s) => {
      const matchQ =
        !q ||
        s.saleNumber.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.cashierName.toLowerCase().includes(q);

      const matchMethod =
        salesFilterMethod === "all" || s.paymentMethod === salesFilterMethod;

      return matchQ && matchMethod;
    });
  }, [reportData, salesSearch, salesFilterMethod]);

  const totalProductsPages = Math.ceil((reportData?.topProducts.length || 0) / PAGE_SIZE) || 1;
  const paginatedProducts = useMemo(() => {
    if (!reportData) return [];
    return reportData.topProducts.slice(
      (productsPage - 1) * PAGE_SIZE,
      productsPage * PAGE_SIZE
    );
  }, [reportData, productsPage]);

  const totalSalesPages = Math.ceil(filteredSales.length / PAGE_SIZE) || 1;
  const paginatedSales = useMemo(() => {
    return filteredSales.slice(
      (salesPage - 1) * PAGE_SIZE,
      salesPage * PAGE_SIZE
    );
  }, [filteredSales, salesPage]);

  const totalReturnsPages = Math.max(
    1,
    Math.ceil((reportData?.returns.length || 0) / PAGE_SIZE)
  );
  const safeReturnsPage = Math.min(returnsPage, totalReturnsPages);
  const paginatedReturns = useMemo(
    () =>
      (reportData?.returns ?? []).slice(
        (safeReturnsPage - 1) * PAGE_SIZE,
        safeReturnsPage * PAGE_SIZE
      ),
    [reportData, safeReturnsPage]
  );

  // Exportar a CSV (Excel compatible con BOM UTF-8)
  const handleExportCsv = () => {
    if (!reportData) return;
    try {
      let csv = "\uFEFF"; // UTF-8 BOM
      csv += `${csvCell(`VENTAS DEL DÍA - ${settings.storeName.toUpperCase()}`)}\n`;
      csv += `Fecha del Reporte:;${csvCell(reportData.reportDate)}\n`;
      csv += `Generado el:;${csvCell(reportData.generatedAt)}\n\n`;

      csv += `RESUMEN FINANCIERO\n`;
      csv += `Ventas Brutas;${csvCell(formatCurrency(reportData.summary.grossSales))}\n`;
      csv += `Devoluciones (-);${csvCell(formatCurrency(reportData.summary.refunds))}\n`;
      csv += `Ventas Netas;${csvCell(formatCurrency(reportData.summary.netSales))}\n`;
      csv += `Costo Mercaderia Vendida;${csvCell(formatCurrency(reportData.summary.totalCost))}\n`;
      csv += `Utilidad Bruta;${csvCell(formatCurrency(reportData.summary.grossProfit))}\n`;
      csv += `Margen de Ganancia;${csvCell(`${reportData.summary.profitMargin.toFixed(1)}%`)}\n`;
      csv += `Tickets Emitidos;${csvCell(reportData.summary.totalSalesCount)}\n`;
      csv += `Ticket Promedio;${csvCell(formatCurrency(reportData.summary.averageTicket))}\n\n`;

      csv += `MEDIOS DE PAGO\n`;
      csv += `Efectivo;${csvCell(formatCurrency(reportData.payments.cash))}\n`;
      csv += `QR;${csvCell(formatCurrency(reportData.payments.transfer))}\n`;
      if (settings.enableCardPayment || reportData.payments.card !== 0) {
        csv += `Tarjeta;${csvCell(formatCurrency(reportData.payments.card))}\n`;
      }
      if (settings.enableOtherPayment || reportData.payments.other !== 0) {
        csv += `Otros Medios;${csvCell(formatCurrency(reportData.payments.other))}\n`;
      }
      csv += `\n`;

      csv += `ARQUEOS DE CAJA\n`;
      csv += `Turno;Caja;Cajero;Apertura;Cierre;Fondo Inicial;Efectivo Esperado;Conteo Fisico;Diferencia;Estado\n`;
      reportData.shifts.forEach((s) => {
        csv += [
          s.shiftNumber,
          s.cashRegisterName,
          s.cashierName,
          s.openedAt,
          s.closedAt || "En curso",
          s.initialCash.toFixed(2),
          s.expectedCash.toFixed(2),
          s.actualCash !== null ? s.actualCash.toFixed(2) : "Pendiente",
          s.difference !== null ? s.difference.toFixed(2) : "Pendiente",
          s.status,
        ]
          .map(csvCell)
          .join(";") + "\n";
      });
      csv += `\n`;

      csv += `DETALLE DE VENTAS DEL DIA\n`;
      csv += `Ticket;Hora;Cliente;Caja/Canal;Operador;Metodo;Total Original;Devuelto;Total Neto;Utilidad;Estado\n`;
      reportData.sales.forEach((s) => {
        csv += [
          s.saleNumber,
          s.time,
          s.customerName,
          s.cashRegisterName,
          s.cashierName,
          s.paymentMethod,
          s.originalTotal.toFixed(2),
          s.refundedAmount.toFixed(2),
          s.netTotal.toFixed(2),
          s.profit.toFixed(2),
          s.status,
        ]
          .map(csvCell)
          .join(";") + "\n";
      });

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `Ventas_del_dia_${reportData.reportDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Archivo CSV generado y descargado exitosamente.");
    } catch {
      toast.error("Error al exportar los datos.");
    }
  };

  if (isLoading) {
    return <ReportesLoading />;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* =========================================================================
          1. HEADER CON SELECTOR DE FECHA Y ACCIONES DE EXPORTACIÓN
          ========================================================================= */}
      <div className="admin-page-header flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-2 border-b border-admin-card-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="admin-page-title">Ventas del día</h1>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <span className={cn("h-2 w-2 rounded-full", reportData?.isToday ? "bg-emerald-500" : "bg-slate-400")} />
              <span className={reportData?.isToday ? "text-emerald-700 dark:text-emerald-400" : "text-admin-muted"}>
                {reportData?.isToday ? "Hoy" : "Día anterior"}
              </span>
            </div>
          </div>
          <p className="admin-page-description">Ingresos, devoluciones y cierres por día.</p>
        </div>

        {/* Barra de herramientas: Selector de Fecha + Botones de Reporte */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Botones de Acceso Rápido */}
          <div className="admin-segments" role="group" aria-label="Acceso rápido de fecha">
            <button
              type="button"
              onClick={() => setQuickDate("today")}
              aria-pressed={selectedDate === businessDate(new Date())}
              className="admin-segment"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setQuickDate("yesterday")}
              aria-pressed={selectedDate === businessDate(addBusinessDays(new Date(), -1))}
              className="admin-segment"
            >
              Ayer
            </button>
          </div>

          {/* Selector de Fecha */}
          <div className="flex items-center gap-1.5 bg-admin-card-bg border border-admin-card-border rounded-xl px-2.5 py-1">
            <Calendar className="h-3.5 w-3.5 text-admin-muted" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => selectReportDate(e.target.value)}
              className="text-xs font-bold text-admin-text bg-transparent border-none p-0 focus:outline-none cursor-pointer"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loadReport(selectedDate)}
            disabled={isLoading}
            className="h-9 px-2.5 rounded-xl border-admin-card-border"
            title="Refrescar datos"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          </Button>

          {/* Exportar a CSV / Excel */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!reportData || isLoading}
            className="h-9 rounded-xl text-xs font-bold gap-1.5 border-admin-card-border text-admin-secondary hover:bg-slate-50 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Excel / CSV</span>
          </Button>

          {/* Imprimir Reporte Z Térmico (80mm) */}
          <Button
            size="sm"
            onClick={() => setThermalModalOpen(true)}
            disabled={!reportData || isLoading}
            className="h-9 rounded-xl text-xs font-semibold gap-1.5 bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Imprimir (80 mm)</span>
          </Button>
        </div>
      </div>

      {loadError && !isLoading && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadReport(selectedDate)}
            className="h-8 rounded-lg text-xs font-bold gap-1.5 border-rose-300 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:text-rose-200 cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reintentar</span>
          </Button>
        </div>
      )}

      {reportData && (
        <>
          {/* =========================================================================
              2. TARJETAS BENTO KPI DEL BALANCE DIARIO
              ========================================================================= */}
          <div className="admin-kpi-grid">
        {/* Card 1: Ventas Netas Reales */}
        <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
              Venta Neta Total
            </span>
            <div className="h-8 w-8 rounded-xl bg-admin-brand-subtle text-admin-brand-text flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-semibold text-admin-text">
              {formatCurrency(reportData?.summary.netSales || 0)}
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-admin-card-border flex items-center justify-between text-[11px] text-admin-muted">
            <span>Bruto: {formatCurrency(reportData?.summary.grossSales || 0)}</span>
            {reportData && reportData.summary.refunds > 0 && (
              <span className="text-amber-600 font-bold">
                Dev: -{formatCurrency(reportData.summary.refunds)}
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Utilidad Bruta & Margen */}
        <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
              Ganancia Bruta Real
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(reportData?.summary.grossProfit || 0)}
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              ({(reportData?.summary.profitMargin ?? 0).toFixed(1)}% margen)
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-admin-card-border flex items-center justify-between text-[11px] text-admin-muted">
            <span>Costo Mercadería:</span>
            <span className="font-bold">{formatCurrency(reportData?.summary.totalCost || 0)}</span>
          </div>
        </div>

        {/* Card 3: Desglose de Medios de Pago */}
        <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
              Flujo de Cobro
            </span>
            <div className="h-8 w-8 rounded-xl bg-admin-brand-subtle text-admin-brand-text flex items-center justify-center">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-admin-muted">Efectivo:</span>
              <span className="font-semibold text-admin-text">
                {formatCurrency(reportData?.payments.cash || 0)}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-admin-muted">QR:</span>
              <span className="font-semibold text-admin-brand-text">
                {formatCurrency(reportData?.payments.transfer || 0)}
              </span>
            </div>
            {(settings.enableCardPayment || (reportData?.payments.card || 0) !== 0) && (
              <div className="flex justify-between items-center text-xs">
                <span className="text-admin-muted">Tarjeta:</span>
                <span className="font-semibold text-admin-text">
                  {formatCurrency(reportData?.payments.card || 0)}
                </span>
              </div>
            )}
            {(settings.enableOtherPayment || (reportData?.payments.other || 0) !== 0) && (
              <div className="flex justify-between items-center text-xs">
                <span className="text-admin-muted">Otros Medios:</span>
                <span className="font-semibold text-admin-text">
                  {formatCurrency(reportData?.payments.other || 0)}
                </span>
              </div>
            )}
          </div>
          <div className="mt-2 pt-2 border-t border-admin-card-border flex items-center justify-between text-[11px] text-admin-muted">
            <span>{reportData?.summary.totalSalesCount || 0} tickets emitidos</span>
            <span>Prom: {formatCurrency(reportData?.summary.averageTicket || 0)}</span>
          </div>
        </div>

        {/* Card 4: Auditoría de Cajas (Cuadre Ciego) */}
        <div className="admin-financial-card admin-panel p-4 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-admin-muted uppercase tracking-wider">
              Cuadre de Cajas Físicas
            </span>
            <div
              className={cn(
                "h-8 w-8 rounded-xl flex items-center justify-center",
                (reportData?.cashDrawerSummary.totalDifference || 0) === 0
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950"
                  : (reportData?.cashDrawerSummary.totalDifference || 0) < 0
                  ? "bg-rose-50 text-rose-600 dark:bg-rose-950"
                  : "bg-amber-50 text-amber-600 dark:bg-amber-950"
              )}
            >
              {(reportData?.cashDrawerSummary.totalDifference || 0) === 0 ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={cn(
                "text-2xl font-semibold",
                (reportData?.cashDrawerSummary.totalDifference || 0) === 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : (reportData?.cashDrawerSummary.totalDifference || 0) < 0
                  ? "text-rose-600"
                  : "text-amber-600"
              )}
            >
              {reportData && reportData.cashDrawerSummary.totalDifference !== 0
                ? `${reportData.cashDrawerSummary.totalDifference > 0 ? "+" : ""}${formatCurrency(reportData.cashDrawerSummary.totalDifference)}`
                : formatCurrency(0)}
            </span>
            <span className="text-[10px] text-admin-muted">
              {(reportData?.cashDrawerSummary.closedShiftsCount || 0) === 0
                ? "Sin cierres aún"
                : (reportData?.cashDrawerSummary.totalDifference || 0) === 0
                ? "Cuadre Exacto"
                : (reportData?.cashDrawerSummary.totalDifference || 0) < 0
                ? "Faltante en Gaveta"
                : "Sobrante"}
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-admin-card-border flex items-center justify-between text-[11px] text-admin-muted">
            <span>{reportData?.cashDrawerSummary.closedShiftsCount || 0} cajas arqueadas</span>
            {reportData && reportData.cashDrawerSummary.openShiftsCount > 0 && (
              <span className="text-amber-600 font-bold">
                {reportData.cashDrawerSummary.openShiftsCount} aún abierta(s)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          3. PESTAÑAS DE ANÁLISIS DETALLADO
          ========================================================================= */}
      <div className="space-y-4">
        {/* Navegación entre pestañas */}
        <div className="admin-segments max-sm:grid! max-sm:w-full max-sm:grid-cols-2 max-sm:items-stretch! max-sm:[&_button]:min-h-11 max-sm:[&_button]:px-2! max-sm:[&_button]:text-left max-sm:[&_svg]:shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("resumen")}
            aria-pressed={activeTab === "resumen"}
            className="admin-segment"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Balance Consolidado</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("turnos")}
            aria-pressed={activeTab === "turnos"}
            className="admin-segment"
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>Arqueo de Turnos ({reportData?.shifts.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("productos")}
            aria-pressed={activeTab === "productos"}
            className="admin-segment"
          >
            <Package className="h-3.5 w-3.5" />
            <span>Productos más vendidos ({reportData?.topProducts.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("devoluciones")}
            aria-pressed={activeTab === "devoluciones"}
            className="admin-segment"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Devoluciones del día ({reportData?.returns.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ventas")}
            aria-pressed={activeTab === "ventas"}
            className="admin-segment"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Detalle de Ventas ({reportData?.sales.length || 0})</span>
          </button>
        </div>

        {/* =========================================================================
            PESTAÑA 1: BALANCE CONSOLIDADO
            ========================================================================= */}
        {activeTab === "resumen" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Desglose de Ventas y Utilidades */}
            <div className="p-5 admin-panel space-y-4">
              <h3 className="font-bold text-sm text-admin-text flex items-center gap-2">
                <Receipt className="h-4 w-4 text-admin-brand-text" />
                Estado de Resultados Diario
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-admin-card-border">
                  <span className="text-admin-muted">Ventas Brutas Facturadas:</span>
                  <span className="font-bold text-admin-text">
                    {formatCurrency(reportData?.summary.grossSales || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-admin-card-border text-amber-600">
                  <span>(-) Devoluciones / Reintegros:</span>
                  <span className="font-bold">
                    -{formatCurrency(reportData?.summary.refunds || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-admin-card-border font-semibold text-sm">
                  <span>(=) VENTAS NETAS:</span>
                  <span className="text-admin-brand-text">
                    {formatCurrency(reportData?.summary.netSales || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-admin-card-border text-admin-muted">
                  <span>(-) Costo de Mercancía Vendida (COGS):</span>
                  <span className="font-bold text-admin-secondary">
                    -{formatCurrency(reportData?.summary.totalCost || 0)}
                  </span>
                </div>
                <div className="flex justify-between py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 text-emerald-800 dark:text-emerald-300 font-semibold text-sm border border-emerald-200 dark:border-emerald-800">
                  <span>(=) GANANCIA BRUTA DEL DÍA:</span>
                  <span>{formatCurrency(reportData?.summary.grossProfit || 0)}</span>
                </div>
              </div>
            </div>

            {/* Desglose por Canales y Cajas */}
            <div className="p-5 admin-panel space-y-4">
              <h3 className="font-bold text-sm text-admin-text flex items-center gap-2">
                <Building2 className="h-4 w-4 text-admin-brand-text" />
                Segregación por Canal de Cobro
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-admin-raised border border-slate-200/80 dark:border-slate-750 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                      Cajas Físicas Mostrador (POS)
                    </span>
                    <span className="text-xs font-semibold text-admin-muted">
                      {reportData?.channels.posShiftCount || 0} tickets
                    </span>
                  </div>
                  <div className="flex justify-between text-admin-muted pt-1 text-xs">
                    <span>Recaudado en gavetas:</span>
                    <span className="font-semibold text-admin-text text-sm">
                      {formatCurrency(reportData?.channels.posShiftRevenue || 0)}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-admin-brand-subtle border border-admin-brand-light space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-admin-brand-text flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-admin-brand-text" />
                      Ventas Administrativas Directas
                    </span>
                    <span className="text-xs font-semibold text-admin-brand-text">
                      {reportData?.channels.administrativeCount || 0} tickets
                    </span>
                  </div>
                  <div className="flex justify-between text-admin-brand-text pt-1 text-xs">
                    <span>Recaudado fuera de caja física:</span>
                    <span className="font-semibold text-admin-brand-text text-sm">
                      {formatCurrency(reportData?.channels.administrativeRevenue || 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            PESTAÑA 2: ARQUEO DE TURNOS DE CAJA
            ========================================================================= */}
        {activeTab === "turnos" && (
          <div className="admin-panel overflow-hidden">
            <div className="p-4 border-b border-admin-card-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-admin-text">
                  Arqueos por caja
                </h3>
                <p className="text-xs text-admin-muted">
                  Verificación de fondos iniciales, cobros en efectivo y cuadre de conteo ciego.
                </p>
              </div>
              <Link href="/portal/cajas">
                <Button variant="outline" size="sm" className="text-xs h-8 rounded-lg gap-1">
                  <span>Ir a Control de Cajas</span>
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Turno</th>
                    <th className="py-3 px-4">Caja</th>
                    <th className="py-3 px-4">Cajero</th>
                    <th className="py-3 px-4">Horario</th>
                    <th className="py-3 px-4">Fondo Inicial</th>
                    <th className="py-3 px-4">Efectivo Cobrado</th>
                    <th className="py-3 px-4">Saldo Esperado</th>
                    <th className="py-3 px-4">Conteo Físico</th>
                    <th className="py-3 px-4 text-center">Diferencia</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reportData?.shifts.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-8 text-admin-muted">
                        No se abrieron turnos de caja en esta fecha.
                      </td>
                    </tr>
                  ) : (
                    reportData?.shifts.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-admin-text">
                          {s.shiftNumber}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                          {s.cashRegisterName}
                        </td>
                        <td className="py-3 px-4 font-bold text-admin-text">
                          {s.cashierName}
                        </td>
                        <td className="py-3 px-4 text-admin-muted whitespace-nowrap">
                          {s.openedAt} {s.closedAt ? `→ ${s.closedAt}` : "(Abierto)"}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatCurrency(s.initialCash)}
                        </td>
                        <td className="py-3 px-4 text-admin-text font-bold">
                          {formatCurrency(s.cashSales)}
                        </td>
                        <td className="py-3 px-4 font-bold text-admin-brand-text">
                          {formatCurrency(s.expectedCash)}
                        </td>
                        <td className="py-3 px-4 font-bold">
                          {s.actualCash !== null ? formatCurrency(s.actualCash) : (
                            <span className="text-admin-muted italic">Pendiente</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {s.difference === null ? (
                            <span className="text-admin-muted">-</span>
                          ) : s.difference === 0 ? (
                            <span className="font-semibold text-xs text-emerald-600">{formatCurrency(0)}</span>
                          ) : s.difference < 0 ? (
                            <span className="font-semibold text-xs text-rose-600">
                              {formatCurrency(s.difference)} (Faltante)
                            </span>
                          ) : (
                            <span className="font-semibold text-xs text-amber-600">
                              +{formatCurrency(s.difference)} (Sobrante)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                s.status === "open" ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                              )}
                            />
                            <span
                              className={
                                s.status === "open"
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-admin-muted"
                              }
                            >
                              {s.status === "open" ? "Abierto" : "Cerrado"}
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
              currentPage={safeReturnsPage}
              totalPages={totalReturnsPages}
              totalItems={reportData?.returns.length || 0}
              pageSize={PAGE_SIZE}
              itemName="devoluciones"
              onPageChange={setReturnsPage}
            />
          </div>
        )}

        {/* =========================================================================
            PESTAÑA 3: TOP PRODUCTOS VENDIDOS
            ========================================================================= */}
        {activeTab === "productos" && (
          <div className="admin-panel overflow-hidden">
            <div className="p-4 border-b border-admin-card-border">
              <h3 className="font-bold text-sm text-admin-text">
                Ranking de Productos por Recaudación y Margen
              </h3>
              <p className="text-xs text-admin-muted">
                Detalle de unidades cobradas, unidades devueltas y ganancia neta generada.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Producto</th>
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4 text-center">Vendidas</th>
                    <th className="py-3 px-4 text-center">Devueltas</th>
                    <th className="py-3 px-4 text-center">Netas</th>
                    <th className="py-3 px-4 text-right">Recaudación Neta</th>
                    <th className="py-3 px-4 text-right">Costo Total</th>
                    <th className="py-3 px-4 text-right">Ganancia Bruta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-admin-muted">
                        No hay ventas registradas en esta fecha.
                      </td>
                    </tr>
                  ) : (
                    paginatedProducts.map((p, idx) => (
                      <tr key={p.productId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-admin-muted font-bold w-4">
                              #{(productsPage - 1) * PAGE_SIZE + idx + 1}
                            </span>
                            <span className="font-bold text-admin-text">
                              {p.productName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-admin-muted">
                          {p.sku || "N/A"}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-700">
                          {p.unitsSold}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-amber-600">
                          {p.unitsReturned > 0 ? `-${p.unitsReturned}` : "0"}
                        </td>
                        <td className="py-3 px-4 text-center font-semibold text-admin-text">
                          {p.netUnits}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-admin-text">
                          {formatCurrency(p.revenue)}
                        </td>
                        <td className="py-3 px-4 text-right text-admin-muted">
                          {formatCurrency(p.cost)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(p.profit)}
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
              totalItems={reportData?.topProducts.length || 0}
              pageSize={PAGE_SIZE}
              itemName="productos"
              onPageChange={setProductsPage}
            />
          </div>
        )}

        {/* =========================================================================
            PESTAÑA 4: AUDITORÍA DE DEVOLUCIONES DEL DÍA
            ========================================================================= */}
        {activeTab === "devoluciones" && (
          <div className="admin-panel overflow-hidden">
            <div className="p-4 border-b border-admin-card-border">
              <h3 className="font-bold text-sm text-admin-text">
                Registro Oficial de Devoluciones y Salidas de Gaveta
              </h3>
              <p className="text-xs text-admin-muted">
                Trazabilidad de cada reingreso de mercancía autorizado por supervisión.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ticket Venta</th>
                    <th className="py-3 px-4">Hora</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Cajero</th>
                    <th className="py-3 px-4 text-right">Monto Devuelto</th>
                    <th className="py-3 px-4">Motivo / Auditoría</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedReturns.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-admin-muted">
                        No se registraron devoluciones en esta fecha.
                      </td>
                    </tr>
                  ) : (
                    paginatedReturns.map((r, idx) => (
                      <tr key={r.id ?? `${r.saleId}-${r.time}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-admin-text">
                          #{r.saleNumber}
                        </td>
                        <td className="py-3 px-4 text-admin-muted whitespace-nowrap">
                          {r.time}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                          {r.customerName}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {r.cashierName}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-amber-600">
                          -{formatCurrency(r.refundedAmount)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 italic">
                          {r.notes || "Sin observaciones registradas"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={safeReturnsPage}
              totalPages={totalReturnsPages}
              totalItems={reportData?.returns.length || 0}
              pageSize={PAGE_SIZE}
              itemName="devoluciones"
              onPageChange={setReturnsPage}
            />
          </div>
        )}

        {/* =========================================================================
            PESTAÑA 5: DETALLE DE TODAS LAS VENTAS DEL DÍA
            ========================================================================= */}
        {activeTab === "ventas" && (
          <div className="admin-panel overflow-hidden space-y-3">
            {/* Filtros de búsqueda */}
            <div className="p-4 border-b border-admin-card-border flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-admin-muted" />
                <Input
                  value={salesSearch}
                  onChange={(e) => {
                    setSalesSearch(e.target.value);
                    setSalesPage(1);
                  }}
                  placeholder="Buscar ticket, cliente o cajero..."
                  className="h-9 pl-8 text-xs rounded-xl bg-admin-raised border-slate-200"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={salesFilterMethod}
                  onChange={(e) => {
                    setSalesFilterMethod(e.target.value);
                    setSalesPage(1);
                  }}
                  className="h-9 px-3 text-xs rounded-xl bg-admin-raised border border-slate-200 font-medium text-slate-700"
                >
                  <option value="all">Todos los Métodos</option>
                  <option value="cash">Efectivo</option>
                  <option value="transfer">QR</option>
                  {(settings.enableCardPayment ||
                    (reportData?.payments.card || 0) !== 0 ||
                    salesFilterMethod === "card") && <option value="card">Tarjeta</option>}
                  {(settings.enableOtherPayment ||
                    (reportData?.payments.other || 0) !== 0 ||
                    salesFilterMethod === "other") && <option value="other">Otro</option>}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-admin-raised border-b border-admin-card-border text-[11px] font-bold text-admin-muted uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Hora</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Terminal / Canal</th>
                    <th className="py-3 px-4">Cajero</th>
                    <th className="py-3 px-4">Método</th>
                    <th className="py-3 px-4 text-right">Venta Neta</th>
                    <th className="py-3 px-4 text-right">Ganancia</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedSales.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-admin-muted">
                        No se encontraron tickets con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    paginatedSales.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-admin-text">
                          #{s.saleNumber}
                        </td>
                        <td className="py-3 px-4 text-admin-muted whitespace-nowrap">
                          {s.time}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800 dark:text-slate-200">
                          {s.customerName}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {s.cashRegisterName}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {s.cashierName}
                        </td>
                        <td className="py-3 px-4">
                          <span className="capitalize font-semibold text-slate-700">
                            {s.paymentMethod === "cash"
                              ? "Efectivo"
                              : s.paymentMethod === "card"
                              ? "Tarjeta"
                              : s.paymentMethod === "other"
                              ? "Otro"
                              : "QR / Transf."}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {s.refundedAmount > 0 ? (
                            <div className="flex flex-col">
                              <span className="font-semibold text-admin-text">
                                {formatCurrency(s.netTotal)}
                              </span>
                              <span className="text-[10px] text-amber-600 line-through">
                                Orig: {formatCurrency(s.originalTotal)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-semibold text-admin-text">
                              {formatCurrency(s.netTotal)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-600">
                          {formatCurrency(s.profit)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                s.status === "completed"
                                  ? "bg-emerald-500"
                                  : s.status === "refunded"
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                              )}
                            />
                            <span
                              className={cn(
                                s.status === "completed"
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : s.status === "refunded"
                                  ? "text-amber-700 dark:text-amber-400"
                                  : "text-rose-700 dark:text-rose-400"
                              )}
                            >
                              {s.status === "completed"
                                ? "Completada"
                                : s.status === "refunded"
                                ? "Devolución"
                                : "Anulada"}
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
              currentPage={salesPage}
              totalPages={totalSalesPages}
              totalItems={filteredSales.length}
              pageSize={PAGE_SIZE}
              itemName="tickets"
              onPageChange={setSalesPage}
            />
          </div>
        )}
      </div>
        </>
      )}

      {/* =========================================================================
          4. MODAL DE TIRA TÉRMICA 80MM (REPORTE Z FISCAL DE CIERRE)
          ========================================================================= */}
      <Dialog open={thermalModalOpen} onOpenChange={setThermalModalOpen}>
        <DialogContent className="sm:max-w-xs w-[calc(100vw-2rem)] p-0 rounded-xl bg-white text-slate-900 border border-slate-200 max-h-[88dvh] flex flex-col overflow-hidden print:max-h-none print:overflow-visible print:p-0 print:border-none print:shadow-none">
          <div className="thermal-scroll-area flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 print:overflow-visible print:p-0">
          <div id="thermal-reporte-z" className="space-y-3 font-mono text-xs">
            {/* Encabezado */}
            <div className="text-center pb-3 border-b border-dashed border-slate-300">
              <h2 className="text-base font-semibold tracking-tight uppercase break-words">
                {settings.storeName}
              </h2>
              <p className="text-[10px] text-admin-muted">Punto de Venta Central</p>
              <div className="my-1.5 py-1 px-2 rounded bg-slate-900 text-white font-semibold text-[11px] text-center">
                VENTAS DEL DÍA
              </div>
              <p className="text-[10px] text-slate-600">
                Fecha Contable: <strong>{reportData?.reportDate}</strong>
              </p>
              <p className="text-[9px] text-admin-muted">
                Emitido: {reportData?.generatedAt}
              </p>
            </div>

            {/* Resumen de Ventas */}
            <div className="space-y-1 text-[11px] pb-2 border-b border-dashed border-slate-200">
              <div className="font-bold text-[10px] text-admin-muted uppercase tracking-wider">
                Ventas & Facturación
              </div>
              <div className="flex justify-between gap-2">
                <span>Venta Bruta:</span>
                <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.summary.grossSales || 0)}</span>
              </div>
              <div className="flex justify-between gap-2 text-rose-600">
                <span>Devoluciones (-):</span>
                <span className="tabular-nums shrink-0">-{formatCurrency(reportData?.summary.refunds || 0)}</span>
              </div>
              <div className="flex justify-between gap-2 font-semibold text-sm pt-1 border-t border-slate-200">
                <span>VENTA NETA:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(reportData?.summary.netSales || 0)}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-admin-muted">
                <span>Tickets Emitidos:</span>
                <span className="tabular-nums shrink-0">{reportData?.summary.totalSalesCount || 0}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-admin-muted">
                <span>Ticket Promedio:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(reportData?.summary.averageTicket || 0)}</span>
              </div>
            </div>

            {/* Medios de Pago */}
            <div className="space-y-1 text-[11px] pb-2 border-b border-dashed border-slate-200">
              <div className="font-bold text-[10px] text-admin-muted uppercase tracking-wider">
                Medios de Pago
              </div>
              <div className="flex justify-between gap-2">
                <span>Efectivo:</span>
                <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.payments.cash || 0)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>QR:</span>
                <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.payments.transfer || 0)}</span>
              </div>
              {(settings.enableCardPayment || (reportData?.payments.card || 0) !== 0) && (
                <div className="flex justify-between gap-2">
                  <span>Tarjeta:</span>
                  <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.payments.card || 0)}</span>
                </div>
              )}
              {(settings.enableOtherPayment || (reportData?.payments.other || 0) !== 0) && (
                <div className="flex justify-between gap-2">
                  <span>Otros Medios:</span>
                  <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.payments.other || 0)}</span>
                </div>
              )}
            </div>

            {/* Arqueo de Cajas Físicas */}
            <div className="space-y-1 text-[11px] pb-2 border-b border-dashed border-slate-200">
              <div className="font-bold text-[10px] text-admin-muted uppercase tracking-wider">
                Control de Gavetas
              </div>
              <div className="flex justify-between gap-2">
                <span>Fondo Inicial:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(reportData?.cashDrawerSummary.totalInitialCash || 0)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Efectivo Esperado:</span>
                <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.cashDrawerSummary.totalExpectedCash || 0)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Conteo Físico:</span>
                <span className="font-bold tabular-nums shrink-0">{formatCurrency(reportData?.cashDrawerSummary.totalActualCash || 0)}</span>
              </div>
              <div className="flex justify-between gap-2 font-semibold pt-1 border-t border-slate-200">
                <span>Diferencia Total:</span>
                <span
                  className={cn(
                    "tabular-nums shrink-0",
                    (reportData?.cashDrawerSummary.totalDifference || 0) === 0
                      ? "text-emerald-700"
                      : "text-rose-600"
                  )}
                >
                  {formatCurrency(reportData?.cashDrawerSummary.totalDifference || 0)}
                </span>
              </div>
            </div>

            {/* Utilidad y Rendimiento */}
            <div className="space-y-1 text-[11px] pb-2 border-b border-dashed border-slate-200">
              <div className="font-bold text-[10px] text-admin-muted uppercase tracking-wider">
                Rentabilidad
              </div>
              <div className="flex justify-between gap-2">
                <span>Costo Mercancía:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(reportData?.summary.totalCost || 0)}</span>
              </div>
              <div className="flex justify-between gap-2 font-semibold text-emerald-700 text-xs">
                <span>Ganancia Bruta:</span>
                <span className="tabular-nums shrink-0">{formatCurrency(reportData?.summary.grossProfit || 0)}</span>
              </div>
              <div className="flex justify-between gap-2 text-[10px] text-admin-muted">
                <span>Margen sobre Ventas:</span>
                <span className="font-bold tabular-nums shrink-0">{(reportData?.summary.profitMargin ?? 0).toFixed(1)}%</span>
              </div>
            </div>

            {/* Firmas de Autorización */}
            <div className="pt-4 text-center space-y-6 text-[10px] text-admin-muted thermal-item">
              <div>
                <p className="border-t border-slate-400 pt-1 w-3/4 mx-auto font-bold text-slate-800">
                  Firma Supervisor de Caja
                </p>
                <p className="text-[9px]">Validación de Arqueo Físico</p>
              </div>
              <div>
                <p className="border-t border-slate-400 pt-1 w-3/4 mx-auto font-bold text-slate-800">
                  Firma Administrador General
                </p>
                <p className="text-[9px]">Cierre Fiscal y Contable</p>
              </div>
            </div>
          </div>
          </div>

          <div className="shrink-0 flex items-center gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50/90 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setThermalModalOpen(false)}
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
              <span>Imprimir Tira</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
