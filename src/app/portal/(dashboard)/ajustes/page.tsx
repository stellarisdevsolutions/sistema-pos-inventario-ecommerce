"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  Building2,
  Check,
  Clock,
  CreditCard,
  Edit2,
  ExternalLink,
  FileText,
  Globe,
  Info,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Palette,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  Save,
  Share2,
  SlidersHorizontal,
  Store,
  Trash2,
  Upload,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  COUNTRY_CODE,
  buildWhatsappFromLocalInput,
  extractWhatsappLocalNumber,
  formatWhatsappDisplay,
} from "@/lib/phone";
import { useAuth } from "@/context/auth-context";
import { useStoreSettings } from "@/context/store-settings-context";
import {
  DEFAULT_STORE_SETTINGS,
  formatSocialLabel,
  normalizeHttpUrl,
  normalizeSocialUrl,
  type StoreSettings,
} from "@/lib/store-settings";
import { THEME_PALETTES } from "@/lib/theme-palettes";
import {
  getAdminStoreSettingsAction,
  updateStoreSettingsAction,
} from "@/app/admin/actions/store-settings";
import { uploadBrandLogoAction } from "@/app/admin/actions/upload";
import { optimizeLogoToWebP } from "@/lib/image-optimizer";
import {
  getCashRegistersManagementAction,
  createCashRegisterAction,
  updateCashRegisterAction,
  toggleCashRegisterArchiveAction,
  deleteCashRegisterAction,
  type CashRegisterManagementItem,
} from "@/app/admin/actions/cash-shifts";
import AjustesLoading from "./loading";

type RegisterFilter = "active" | "archived" | "all";
type SettingsTab = "modules" | "storefront" | "business" | "appearance" | "registers";

export default function AjustesPage() {
  const { user } = useAuth();
  const { settings: liveSettings, setSettings: setContextSettings } = useStoreSettings();
  const isAdmin = user?.role === "admin";

  const [activeTab, setActiveTab] = useState<SettingsTab>("modules");

  const [draftSettings, setDraftSettings] = useState<StoreSettings>(liveSettings);
  const [savedSnapshot, setSavedSnapshot] = useState<StoreSettings>(liveSettings);
  const [activeVariantProductsCount, setActiveVariantProductsCount] = useState(0);
  const [isThemeLocked, setIsThemeLocked] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [uploadingLogoTarget, setUploadingLogoTarget] = useState<
    "storeLogoUrl" | "adminLogoUrl" | null
  >(null);
  const canEditAppearance = isAdmin && !isThemeLocked;

  const [registers, setRegisters] = useState<CashRegisterManagementItem[]>([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    activeCount: 0,
    archivedCount: 0,
    openShiftsCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [filter, setFilter] = useState<RegisterFilter>("active");

  // Modal Crear / Editar Caja Física
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingRegister, setEditingRegister] = useState<CashRegisterManagementItem | null>(null);
  const [registerName, setRegisterName] = useState("");
  const [registerCode, setRegisterCode] = useState("");
  const [registerLocation, setRegisterLocation] = useState("");
  const [isSavingForm, setIsSavingForm] = useState(false);

  // Modal Confirmar Archivo
  const [archiveTarget, setArchiveTarget] = useState<CashRegisterManagementItem | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  // Modal Confirmar Eliminación
  const [deleteTarget, setDeleteTarget] = useState<CashRegisterManagementItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [regRes, settingsRes] = await Promise.all([
        getCashRegistersManagementAction(),
        getAdminStoreSettingsAction(),
      ]);

      if (regRes.success) {
        setRegisters(regRes.registers);
        setSummary(regRes.summary);
      } else {
        toast.error(regRes.error || "No se pudo cargar la configuración de cajas.");
      }

      if (settingsRes.success && settingsRes.settings) {
        setDraftSettings(settingsRes.settings);
        setSavedSnapshot(settingsRes.settings);
        setContextSettings(settingsRes.settings);
        setActiveVariantProductsCount(settingsRes.activeVariantProductsCount ?? 0);
        setIsThemeLocked(Boolean(settingsRes.isThemeLocked));
      } else if (!settingsRes.success) {
        toast.error(settingsRes.error || "No se pudo cargar la configuración del negocio.");
      }
    } catch {
      toast.error("Error de conexión al cargar Ajustes.");
    } finally {
      setHasLoaded(true);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [regRes, settingsRes] = await Promise.all([
          getCashRegistersManagementAction(),
          getAdminStoreSettingsAction(),
        ]);
        if (cancelled) return;

        if (regRes.success) {
          setRegisters(regRes.registers);
          setSummary(regRes.summary);
        } else {
          toast.error(regRes.error || "No se pudo cargar la configuración de cajas.");
        }

        if (settingsRes.success && settingsRes.settings) {
          setDraftSettings(settingsRes.settings);
          setSavedSnapshot(settingsRes.settings);
          setContextSettings(settingsRes.settings);
          setActiveVariantProductsCount(settingsRes.activeVariantProductsCount ?? 0);
          setIsThemeLocked(Boolean(settingsRes.isThemeLocked));
        } else if (!settingsRes.success) {
          toast.error(settingsRes.error || "No se pudo cargar la configuración del negocio.");
        }
      } catch {
        if (!cancelled) {
          toast.error("Error de conexión al cargar Ajustes.");
        }
      } finally {
        if (!cancelled) {
          setHasLoaded(true);
          setIsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setContextSettings]);

  useEffect(() => {
    const previewPalette =
      canEditAppearance && activeTab === "appearance"
        ? draftSettings.themePalette
        : savedSnapshot.themePalette;
    document.documentElement.dataset.palette = previewPalette;
    return () => {
      document.documentElement.dataset.palette = savedSnapshot.themePalette;
    };
  }, [
    activeTab,
    canEditAppearance,
    draftSettings.themePalette,
    savedSnapshot.themePalette,
  ]);

  const hasDirtySettings = useMemo(
    () => JSON.stringify(draftSettings) !== JSON.stringify(savedSnapshot),
    [draftSettings, savedSnapshot]
  );

  const filteredRegisters = useMemo(() => {
    if (filter === "active") return registers.filter((r) => r.isActive);
    if (filter === "archived") return registers.filter((r) => !r.isActive);
    return registers;
  }, [registers, filter]);

  const handleSaveSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isAdmin || isSavingSettings) return;
    if (!draftSettings.storeName.trim()) {
      toast.error("El nombre del negocio es obligatorio.");
      setActiveTab("business");
      return;
    }
    if (
      draftSettings.storeMapsUrl.trim() &&
      !normalizeHttpUrl(draftSettings.storeMapsUrl)
    ) {
      toast.error("El enlace de Google Maps debe comenzar con http:// o https://.");
      setActiveTab("storefront");
      return;
    }

    setIsSavingSettings(true);
    try {
      const res = await updateStoreSettingsAction(draftSettings);
      if (res.success && res.settings) {
        setDraftSettings(res.settings);
        setSavedSnapshot(res.settings);
        setContextSettings(res.settings);
        toast.success("Configuración guardada", {
          description: "Los ajustes ya están aplicados en todo el panel y la tienda.",
        });
      } else {
        toast.error(res.error || "No se pudo guardar la configuración.");
      }
    } catch {
      toast.error("Error de conexión al guardar la configuración.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleLogoUpload = async (
    target: "storeLogoUrl" | "adminLogoUrl",
    file: File | undefined
  ) => {
    if (!file || !isAdmin || isSavingSettings || uploadingLogoTarget) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("El archivo del logo no debe superar los 5 MB.");
      return;
    }

    setUploadingLogoTarget(target);
    try {
      const { file: optimizedFile } = await optimizeLogoToWebP(file);
      const formData = new FormData();
      formData.append("file", optimizedFile);

      const res = await uploadBrandLogoAction(formData);
      if (res.success && res.url) {
        setDraftSettings((prev) => ({ ...prev, [target]: res.url }));
        toast.success("Logo subido", {
          description: 'Pulsa "Guardar cambios" para aplicarlo en todo el sistema.',
        });
      } else {
        toast.error(res.error || "No se pudo subir el logo.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "No se pudo procesar la imagen del logo."
      );
    } finally {
      setUploadingLogoTarget(null);
    }
  };

  const suggestNextCode = () => {
    const used = new Set(registers.map((r) => r.code.toUpperCase()));
    let n = registers.length + 1;
    while (used.has(`POS-${String(n).padStart(2, "0")}`)) {
      n += 1;
    }
    return `POS-${String(n).padStart(2, "0")}`;
  };

  const openCreateModal = () => {
    setEditingRegister(null);
    setRegisterName("");
    setRegisterCode(suggestNextCode());
    setRegisterLocation("");
    setFormModalOpen(true);
  };

  const openEditModal = (reg: CashRegisterManagementItem) => {
    setEditingRegister(reg);
    setRegisterName(reg.name);
    setRegisterCode(reg.code);
    setRegisterLocation(reg.location || "");
    setFormModalOpen(true);
  };

  const handleSaveRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerName.trim() || !registerCode.trim()) {
      toast.error("El nombre y el código identificador son obligatorios.");
      return;
    }

    setIsSavingForm(true);
    try {
      const payload = {
        name: registerName.trim(),
        code: registerCode.trim().toUpperCase(),
        location: registerLocation.trim() || null,
      };
      const res = editingRegister
        ? await updateCashRegisterAction({ id: editingRegister.id, ...payload })
        : await createCashRegisterAction(payload);

      if (res.success) {
        toast.success(
          editingRegister
            ? `Caja "${payload.name}" actualizada correctamente.`
            : `Caja "${payload.name}" registrada correctamente.`
        );
        setFormModalOpen(false);
        setEditingRegister(null);
        await loadData();
      } else {
        toast.error(res.error || "No se pudo guardar la caja física.");
      }
    } catch {
      toast.error("Error al guardar la caja física.");
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      const res = await toggleCashRegisterArchiveAction({
        id: archiveTarget.id,
        archive: true,
      });
      if (res.success) {
        toast.success(`Caja "${archiveTarget.name}" archivada sin alterar su historial.`);
        setArchiveTarget(null);
        await loadData();
      } else {
        toast.error(res.error || "No se pudo archivar la caja.");
      }
    } catch {
      toast.error("Error al archivar la caja.");
    } finally {
      setIsArchiving(false);
    }
  };

  const handleRestoreRegister = async (reg: CashRegisterManagementItem) => {
    try {
      const res = await toggleCashRegisterArchiveAction({
        id: reg.id,
        archive: false,
      });
      if (res.success) {
        toast.success(`Caja "${reg.name}" restaurada y disponible en Cajas.`);
        await loadData();
      } else {
        toast.error(res.error || "No se pudo restaurar la caja.");
      }
    } catch {
      toast.error("Error al restaurar la caja.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteCashRegisterAction({ id: deleteTarget.id });
      if (res.success) {
        toast.success(`Caja "${deleteTarget.name}" eliminada definitivamente.`);
        setDeleteTarget(null);
        await loadData();
      } else {
        toast.error(res.error || "No se pudo eliminar la caja.");
      }
    } catch {
      toast.error("Error al eliminar la caja.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (!hasLoaded && isLoading) {
    return <AjustesLoading />;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-8">
      <div className="admin-page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
        <div>
          <h1 className="admin-page-title">Ajustes</h1>
          <p className="admin-page-description">
            Configuración operativa del negocio, módulos activos y terminales físicas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            className="h-10 px-3 rounded-xl border-admin-card-border text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>
          {activeTab !== "registers" && isAdmin && (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSaveSettings()}
              disabled={isSavingSettings || !hasDirtySettings}
              className="h-10 px-4 rounded-xl bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid text-xs font-bold gap-1.5 cursor-pointer"
            >
              {isSavingSettings ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>{hasDirtySettings ? "Guardar cambios" : "Guardado"}</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Pestañas de Ajustes */}
      <div className="admin-segments">
        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          aria-pressed={activeTab === "modules"}
          className="admin-segment"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Módulos y Pagos</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("storefront")}
          aria-pressed={activeTab === "storefront"}
          className="admin-segment"
        >
          <Globe className="h-3.5 w-3.5" />
          <span>Tienda Web</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("business")}
          aria-pressed={activeTab === "business"}
          className="admin-segment"
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Negocio y Tickets</span>
        </button>
        {canEditAppearance && (
          <button
            type="button"
            onClick={() => setActiveTab("appearance")}
            aria-pressed={activeTab === "appearance"}
            className="admin-segment"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Apariencia</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab("registers")}
          aria-pressed={activeTab === "registers"}
          className="admin-segment"
        >
          <Store className="h-3.5 w-3.5" />
          <span>Cajas Físicas ({summary.activeCount})</span>
        </button>
      </div>

      {activeTab !== "registers" && !isAdmin && (
        <div className="admin-panel p-3.5 flex items-center gap-2.5 text-xs text-admin-muted">
          <Info className="h-4 w-4 text-admin-brand-text shrink-0" />
          <span>
            Estás en modo solo lectura. Solo un usuario con rol Administrador puede modificar los
            ajustes globales del sistema.
          </span>
        </div>
      )}

      {/* TAB 1: MÓDULOS Y PAGOS */}
      {activeTab === "modules" && (
        <div className="space-y-4">
          {/* Catálogo e Inventario */}
          <section className="admin-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-admin-card-border pb-3">
              <Layers className="h-4 w-4 text-admin-brand-text" />
              <h2 className="text-base font-semibold text-admin-text">Catálogo e Inventario</h2>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="switch-enable-variants"
                  className="text-sm font-semibold text-admin-text cursor-pointer"
                >
                  Variantes de producto (talla, color u opciones)
                </label>
                <p className="text-xs text-admin-muted leading-relaxed max-w-2xl">
                  Cuando está activado, al crear o editar un producto se muestra la sección para
                  manejar modelos y múltiples variantes. Si lo desactivas, los formularios se
                  simplifican a artículos únicos.
                </p>
              </div>
              <Switch
                id="switch-enable-variants"
                checked={draftSettings.enableVariants}
                disabled={!isAdmin || isSavingSettings}
                aria-label="Activar variantes de producto"
                onCheckedChange={(checked) =>
                  setDraftSettings((prev) => ({ ...prev, enableVariants: checked }))
                }
              />
            </div>

            {!draftSettings.enableVariants && activeVariantProductsCount > 0 && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                Actualmente tienes{" "}
                <strong>
                  {activeVariantProductsCount}{" "}
                  {activeVariantProductsCount === 1
                    ? "producto activo con variante"
                    : "productos activos con variantes"}
                </strong>
                . No perderás ningún dato: podrás seguir vendiéndolos y editando los existentes,
                solo se ocultarán las variantes al crear o editar productos simples.
              </div>
            )}
          </section>

          {/* Medios de Pago */}
          <section className="admin-panel p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-admin-card-border pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-admin-brand-text" />
                <h2 className="text-base font-semibold text-admin-text">
                  Medios de Pago en POS y Cajas
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-900">
                  Efectivo · Siempre activo
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-900">
                  QR · Siempre activo
                </span>
              </div>
            </div>

            <div className="divide-y divide-admin-card-border">
              <div className="flex items-start justify-between gap-4 pb-4">
                <div className="space-y-1">
                  <label
                    htmlFor="switch-enable-card"
                    className="text-sm font-semibold text-admin-text cursor-pointer"
                  >
                    Pago con Tarjeta (POS físico)
                  </label>
                  <p className="text-xs text-admin-muted leading-relaxed max-w-2xl">
                    Muestra la opción de cobro y reintegro con Tarjeta en el Punto de Venta, la
                    conciliación de Cajas y los reportes del día.
                  </p>
                </div>
                <Switch
                  id="switch-enable-card"
                  checked={draftSettings.enableCardPayment}
                  disabled={!isAdmin || isSavingSettings}
                  aria-label="Activar pago con tarjeta"
                  onCheckedChange={(checked) =>
                    setDraftSettings((prev) => ({ ...prev, enableCardPayment: checked }))
                  }
                />
              </div>

              <div className="flex items-start justify-between gap-4 pt-4">
                <div className="space-y-1">
                  <label
                    htmlFor="switch-enable-other-payment"
                    className="text-sm font-semibold text-admin-text cursor-pointer"
                  >
                    Otros Medios de Pago
                  </label>
                  <p className="text-xs text-admin-muted leading-relaxed max-w-2xl">
                    Habilita el botón «Otro medio» al cobrar ventas (vales, transferencias directas
                    u otros) en POS y su columna correspondiente en los reportes.
                  </p>
                </div>
                <Switch
                  id="switch-enable-other-payment"
                  checked={draftSettings.enableOtherPayment}
                  disabled={!isAdmin || isSavingSettings}
                  aria-label="Activar otros medios de pago"
                  onCheckedChange={(checked) =>
                    setDraftSettings((prev) => ({ ...prev, enableOtherPayment: checked }))
                  }
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: TIENDA WEB Y CONTACTO */}
      {activeTab === "storefront" && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            {/* Estado de la tienda online */}
            <section className="admin-panel p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-admin-card-border pb-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-admin-brand-text" />
                  <h2 className="text-base font-semibold text-admin-text">Estado de la Tienda Web</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-admin-card-border px-2.5 py-1 text-[11px] font-semibold text-admin-secondary hover:bg-admin-raised transition-colors"
                  >
                    <span>Ver tienda</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    href="/contacto"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-admin-card-border px-2.5 py-1 text-[11px] font-semibold text-admin-secondary hover:bg-admin-raised transition-colors"
                  >
                    <span>Ver contacto</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="switch-enable-storefront"
                    className="text-sm font-semibold text-admin-text cursor-pointer"
                  >
                    Tienda online activa
                  </label>
                  <p className="text-xs text-admin-muted leading-relaxed max-w-2xl">
                    Habilita el catálogo web público (`/`, `/catalogo`, `/contacto`, `/nosotros`,
                    `/carrito`). Si la desactivas, los visitantes verán una pantalla de tienda
                    pausada con tus datos de contacto y acceso al panel interno.
                  </p>
                </div>
                <Switch
                  id="switch-enable-storefront"
                  checked={draftSettings.enableStorefront}
                  disabled={!isAdmin || isSavingSettings}
                  aria-label="Activar tienda online"
                  onCheckedChange={(checked) =>
                    setDraftSettings((prev) => ({ ...prev, enableStorefront: checked }))
                  }
                />
              </div>
            </section>

            {/* Canales de contacto y ubicación */}
            <section className="admin-panel p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-admin-card-border pb-3">
                <MessageCircle className="h-4 w-4 text-admin-brand-text" />
                <h2 className="text-base font-semibold text-admin-text">
                  Contacto y Ubicación Pública
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label htmlFor="store-whatsapp" className="font-bold text-admin-secondary">
                    WhatsApp para pedidos y consultas
                  </label>
                  <div
                    className={cn(
                      "flex h-10 items-center overflow-hidden rounded-xl border border-admin-card-border bg-admin-card transition-shadow focus-within:ring-2 focus-within:ring-admin-brand/30 focus-within:border-admin-brand",
                      (!isAdmin || isSavingSettings) && "opacity-60 cursor-not-allowed bg-admin-raised/50"
                    )}
                  >
                    <span className="flex h-full items-center border-r border-admin-card-border bg-admin-raised px-3 font-mono text-xs font-bold text-admin-secondary select-none shrink-0">
                      {COUNTRY_CODE}
                    </span>
                    <input
                      id="store-whatsapp"
                      type="tel"
                      inputMode="numeric"
                      value={extractWhatsappLocalNumber(draftSettings.storeWhatsapp)}
                      disabled={!isAdmin || isSavingSettings}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          storeWhatsapp: buildWhatsappFromLocalInput(e.target.value),
                        }))
                      }
                      placeholder="70000000"
                      maxLength={15}
                      className="h-full min-w-0 flex-1 bg-transparent px-3 text-xs font-mono text-admin-text placeholder:text-admin-muted focus:outline-hidden disabled:cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[11px] text-admin-muted">
                    Solo escribe el número local; el código {COUNTRY_CODE} se agrega automáticamente.
                    Habilita el formulario de Contacto, el botón en productos y el envío de carritos.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="store-phone" className="font-bold text-admin-secondary">
                    Teléfono visible
                  </label>
                  <Input
                    id="store-phone"
                    value={draftSettings.storePhone}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storePhone: e.target.value }))
                    }
                    placeholder={`${COUNTRY_CODE} 70000000`}
                    maxLength={40}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                  <p className="text-[11px] text-admin-muted">
                    Se muestra en Contacto, Nosotros, el pie de página y tickets impresos.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="store-email" className="font-bold text-admin-secondary">
                    Correo electrónico
                  </label>
                  <Input
                    id="store-email"
                    type="email"
                    value={draftSettings.storeEmail}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeEmail: e.target.value }))
                    }
                    placeholder="ventas@mitienda.com"
                    maxLength={120}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="store-hours" className="font-bold text-admin-secondary">
                    Horario de atención
                  </label>
                  <Input
                    id="store-hours"
                    value={draftSettings.storeHours}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeHours: e.target.value }))
                    }
                    placeholder="Lun a Sáb · 09:00 a 20:00"
                    maxLength={160}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="store-address" className="font-bold text-admin-secondary">
                    Dirección de tienda física
                  </label>
                  <Input
                    id="store-address"
                    value={draftSettings.storeAddress}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeAddress: e.target.value }))
                    }
                    placeholder="Av. Principal #123, Zona Centro"
                    maxLength={200}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="store-maps-url" className="font-bold text-admin-secondary">
                    Enlace de Google Maps (opcional)
                  </label>
                  <Input
                    id="store-maps-url"
                    type="url"
                    value={draftSettings.storeMapsUrl}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeMapsUrl: e.target.value }))
                    }
                    placeholder="https://maps.google.com/?q=..."
                    maxLength={500}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                  <p className="text-[11px] text-admin-muted">
                    Si lo completas, aparecerá el botón «Cómo llegar en Google Maps» en Contacto y
                    Nosotros.
                  </p>
                </div>
              </div>
            </section>

            {/* Redes Sociales y Sobre Nosotros */}
            <section className="admin-panel p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-admin-card-border pb-3">
                <Share2 className="h-4 w-4 text-admin-brand-text" />
                <h2 className="text-base font-semibold text-admin-text">
                  Redes Sociales y Presentación
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label htmlFor="store-instagram" className="font-bold text-admin-secondary">
                    Instagram
                  </label>
                  <Input
                    id="store-instagram"
                    value={draftSettings.storeInstagram}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeInstagram: e.target.value }))
                    }
                    placeholder="@mitienda o URL"
                    maxLength={160}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="store-facebook" className="font-bold text-admin-secondary">
                    Facebook
                  </label>
                  <Input
                    id="store-facebook"
                    value={draftSettings.storeFacebook}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeFacebook: e.target.value }))
                    }
                    placeholder="mitienda o URL"
                    maxLength={160}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="store-tiktok" className="font-bold text-admin-secondary">
                    TikTok
                  </label>
                  <Input
                    id="store-tiktok"
                    value={draftSettings.storeTiktok}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeTiktok: e.target.value }))
                    }
                    placeholder="@mitienda o URL"
                    maxLength={160}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-admin-card-border text-xs">
                <label
                  htmlFor="store-about"
                  className="font-bold text-admin-secondary inline-flex items-center gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5 text-admin-brand-text" />
                  <span>Descripción de la tienda (página Nosotros)</span>
                </label>
                <textarea
                  id="store-about"
                  rows={3}
                  value={draftSettings.storeAbout}
                  disabled={!isAdmin || isSavingSettings}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, storeAbout: e.target.value }))
                  }
                  maxLength={600}
                  placeholder="Cuéntale a tus clientes qué productos ofrecen, su garantía y cómo trabajan..."
                  className="w-full rounded-xl border border-admin-card-border bg-admin-card-bg p-3 text-xs text-admin-text focus:outline-none focus:ring-2 focus:ring-admin-brand/25 disabled:opacity-60"
                />
                <p className="text-[11px] text-admin-muted">
                  Opcional. Si lo dejas vacío, se mostrará el texto institucional predeterminado en
                  la página Nosotros.
                </p>
              </div>
            </section>
          </div>

          {/* Vista previa rápida de canales en Contacto */}
          <section className="admin-panel p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between gap-2 border-b border-admin-card-border pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-admin-brand-text" />
                <h2 className="text-sm font-semibold text-admin-text">Resumen en Contacto</h2>
              </div>
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-bold border",
                  draftSettings.enableStorefront
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
                    : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900"
                )}
              >
                {draftSettings.enableStorefront ? "Activa" : "Pausada"}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 rounded-xl bg-admin-raised/70 p-2.5">
                <MessageCircle className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-admin-muted font-bold">
                    WhatsApp
                  </p>
                  <p className="font-mono font-semibold text-admin-text truncate">
                    {formatWhatsappDisplay(draftSettings.storeWhatsapp) || "Sin configurar"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-admin-raised/70 p-2.5">
                <Phone className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-admin-muted font-bold">
                    Teléfono
                  </p>
                  <p className="font-semibold text-admin-text truncate">
                    {draftSettings.storePhone.trim() || "Sin configurar"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-admin-raised/70 p-2.5">
                <Mail className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-admin-muted font-bold">
                    Correo
                  </p>
                  <p className="font-semibold text-admin-text truncate">
                    {draftSettings.storeEmail.trim() || "Sin configurar"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-admin-raised/70 p-2.5">
                <Clock className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-admin-muted font-bold">
                    Horario
                  </p>
                  <p className="font-semibold text-admin-text">
                    {draftSettings.storeHours.trim() || "Sin configurar"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl bg-admin-raised/70 p-2.5">
                <MapPin className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-admin-muted font-bold">
                    Dirección y Mapa
                  </p>
                  <p className="font-semibold text-admin-text">
                    {draftSettings.storeAddress.trim() || "Sin dirección"}
                  </p>
                  {normalizeHttpUrl(draftSettings.storeMapsUrl) && (
                    <p className="text-[11px] text-admin-brand-text font-semibold mt-0.5">
                      Enlace de Google Maps listo
                    </p>
                  )}
                </div>
              </div>

              {(normalizeSocialUrl(draftSettings.storeInstagram, "instagram") ||
                normalizeSocialUrl(draftSettings.storeFacebook, "facebook") ||
                normalizeSocialUrl(draftSettings.storeTiktok, "tiktok")) && (
                <div className="flex items-start gap-2.5 rounded-xl bg-admin-raised/70 p-2.5">
                  <Share2 className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-admin-muted font-bold">
                      Redes sociales
                    </p>
                    <p className="font-semibold text-admin-text">
                      {[
                        normalizeSocialUrl(draftSettings.storeInstagram, "instagram") &&
                          `IG: ${formatSocialLabel(draftSettings.storeInstagram, "instagram")}`,
                        normalizeSocialUrl(draftSettings.storeFacebook, "facebook") &&
                          `FB: ${formatSocialLabel(draftSettings.storeFacebook, "facebook")}`,
                        normalizeSocialUrl(draftSettings.storeTiktok, "tiktok") &&
                          `TT: ${formatSocialLabel(draftSettings.storeTiktok, "tiktok")}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-admin-muted leading-relaxed">
              Los cambios se reflejan automáticamente en <strong>Contacto</strong>,{" "}
              <strong>Nosotros</strong> y el pie de página cuando guardas.
            </p>
          </section>
        </form>
      )}

      {/* TAB 3: DATOS DEL NEGOCIO Y TICKETS */}
      {activeTab === "business" && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <section className="admin-panel p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-admin-card-border pb-3">
                <Building2 className="h-4 w-4 text-admin-brand-text" />
                <h2 className="text-base font-semibold text-admin-text">
                  Identidad del Negocio y Tickets
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label htmlFor="store-name" className="font-bold text-admin-secondary">
                    Nombre comercial *
                  </label>
                  <Input
                    id="store-name"
                    value={draftSettings.storeName}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeName: e.target.value }))
                    }
                    placeholder={DEFAULT_STORE_SETTINGS.storeName}
                    maxLength={80}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="store-tagline" className="font-bold text-admin-secondary">
                    Eslogan o subtítulo
                  </label>
                  <Input
                    id="store-tagline"
                    value={draftSettings.storeTagline}
                    disabled={!isAdmin || isSavingSettings}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, storeTagline: e.target.value }))
                    }
                    placeholder="Catálogo en línea"
                    maxLength={120}
                    className="h-10 text-xs rounded-xl border-admin-card-border"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-admin-card-border bg-admin-raised/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-admin-muted">
                  El teléfono, WhatsApp, correo, dirección, horarios y redes sociales ahora se editan
                  en <strong>Tienda Web</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("storefront")}
                  className="font-bold text-admin-brand-text hover:underline cursor-pointer"
                >
                  Ir a Tienda Web →
                </button>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-admin-card-border text-xs">
                <label htmlFor="store-ticket-footer" className="font-bold text-admin-secondary">
                  Mensaje de pie en tickets térmicos (80 mm)
                </label>
                <textarea
                  id="store-ticket-footer"
                  rows={3}
                  value={draftSettings.ticketFooter}
                  disabled={!isAdmin || isSavingSettings}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({ ...prev, ticketFooter: e.target.value }))
                  }
                  maxLength={240}
                  placeholder="¡GRACIAS POR SU COMPRA!&#10;Conserve este ticket para cualquier reclamo o garantía."
                  className="w-full rounded-xl border border-admin-card-border bg-admin-card-bg p-3 text-xs text-admin-text focus:outline-none focus:ring-2 focus:ring-admin-brand/25 disabled:opacity-60"
                />
                <p className="text-[11px] text-admin-muted">
                  Cada salto de línea se imprime en una línea centrada al final del ticket de venta.
                </p>
              </div>
            </section>

            {/* Logos de la marca */}
            <section className="admin-panel p-5 sm:p-6 space-y-4">
              <div className="border-b border-admin-card-border pb-3">
                <h2 className="text-base font-semibold text-admin-text">Logos de la marca</h2>
                <p className="text-xs text-admin-muted mt-0.5">
                  Personaliza el logotipo de la tienda pública (y su favicon) y el ícono del panel
                  administrativo. Acepta SVG, PNG, JPG o WebP (se optimizan automáticamente).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Logo Tienda + Favicon */}
                <div className="rounded-2xl border border-admin-card-border bg-admin-raised/40 p-4 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-admin-text">Logo y Favicon de la Tienda</p>
                    <p className="text-[11px] text-admin-muted">
                      Header, footer y pestaña del navegador en la tienda web.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-store-ink-soft px-3.5 py-2.5 text-white">
                    <span
                      className={cn(
                        "size-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden shadow-xs",
                        draftSettings.storeLogoUrl
                          ? "bg-white p-0.5"
                          : "bg-store-primary text-store-on-primary"
                      )}
                    >
                      <BrandLogo
                        variant="store"
                        logoUrl={draftSettings.storeLogoUrl}
                        alt={draftSettings.storeName}
                      />
                    </span>
                    <span className="text-sm font-extrabold tracking-tight truncate">
                      {draftSettings.storeName.trim() || DEFAULT_STORE_SETTINGS.storeName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="upload-store-logo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      disabled={!isAdmin || isSavingSettings || uploadingLogoTarget !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        void handleLogoUpload("storeLogoUrl", file);
                      }}
                      className="sr-only"
                    />
                    <label
                      htmlFor="upload-store-logo"
                      className={cn(
                        "inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-admin-card-border bg-admin-card-bg text-xs font-semibold text-admin-text hover:bg-admin-raised transition-colors cursor-pointer",
                        (!isAdmin || isSavingSettings || uploadingLogoTarget !== null) &&
                          "opacity-50 pointer-events-none"
                      )}
                    >
                      {uploadingLogoTarget === "storeLogoUrl" ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          <span>Subiendo...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          <span>Subir logo</span>
                        </>
                      )}
                    </label>

                    {draftSettings.storeLogoUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!isAdmin || isSavingSettings || uploadingLogoTarget !== null}
                        onClick={() =>
                          setDraftSettings((prev) => ({ ...prev, storeLogoUrl: "" }))
                        }
                        className="h-9 px-2.5 text-xs text-admin-muted hover:text-admin-text cursor-pointer"
                      >
                        Usar predeterminado
                      </Button>
                    )}
                  </div>
                </div>

                {/* Logo Panel Admin */}
                <div className="rounded-2xl border border-admin-card-border bg-admin-raised/40 p-4 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-admin-text">Logo y Favicon del Panel Admin</p>
                    <p className="text-[11px] text-admin-muted">
                      Sidebar, inicio de sesión y pestaña del navegador en el panel.
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-white"
                    style={{ background: "var(--admin-sidebar-bg)" }}
                  >
                    <span
                      className={cn(
                        "admin-rail-mark overflow-hidden shrink-0",
                        draftSettings.adminLogoUrl && "bg-white p-0.5"
                      )}
                      style={draftSettings.adminLogoUrl ? { background: "#ffffff" } : undefined}
                    >
                      <BrandLogo
                        variant="admin"
                        logoUrl={draftSettings.adminLogoUrl}
                        alt={draftSettings.storeName}
                      />
                    </span>
                    <span className="text-sm font-semibold tracking-tight truncate">
                      {draftSettings.storeName.trim() || DEFAULT_STORE_SETTINGS.storeName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="upload-admin-logo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      disabled={!isAdmin || isSavingSettings || uploadingLogoTarget !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        void handleLogoUpload("adminLogoUrl", file);
                      }}
                      className="sr-only"
                    />
                    <label
                      htmlFor="upload-admin-logo"
                      className={cn(
                        "inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-admin-card-border bg-admin-card-bg text-xs font-semibold text-admin-text hover:bg-admin-raised transition-colors cursor-pointer",
                        (!isAdmin || isSavingSettings || uploadingLogoTarget !== null) &&
                          "opacity-50 pointer-events-none"
                      )}
                    >
                      {uploadingLogoTarget === "adminLogoUrl" ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          <span>Subiendo...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          <span>Subir logo</span>
                        </>
                      )}
                    </label>

                    {draftSettings.adminLogoUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!isAdmin || isSavingSettings || uploadingLogoTarget !== null}
                        onClick={() =>
                          setDraftSettings((prev) => ({ ...prev, adminLogoUrl: "" }))
                        }
                        className="h-9 px-2.5 text-xs text-admin-muted hover:text-admin-text cursor-pointer"
                      >
                        Usar predeterminado
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Vista previa rápida del ticket 80mm */}
          <section className="admin-panel p-5 space-y-3 h-fit">
            <div className="flex items-center gap-2 border-b border-admin-card-border pb-3">
              <Receipt className="h-4 w-4 text-admin-brand-text" />
              <h2 className="text-sm font-semibold text-admin-text">Vista previa en ticket</h2>
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-[11px] text-slate-900 space-y-3 [overflow-wrap:anywhere]">
              <div className="text-center border-b border-dashed border-slate-300 pb-2">
                <p className="text-sm font-bold uppercase tracking-tight">
                  {draftSettings.storeName.trim() || DEFAULT_STORE_SETTINGS.storeName}
                </p>
                {draftSettings.storeAddress.trim() && (
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {draftSettings.storeAddress}
                  </p>
                )}
                {draftSettings.storePhone.trim() && (
                  <p className="text-[10px] text-slate-500">
                    Tel: {draftSettings.storePhone}
                  </p>
                )}
              </div>

              <div className="text-center text-slate-400 py-2">· · · detalle de venta · · ·</div>

              <div className="text-center text-[10px] text-slate-600 border-t border-dashed border-slate-300 pt-2 space-y-0.5">
                {(draftSettings.ticketFooter.trim() || "¡GRACIAS POR SU COMPRA!")
                  .split(/\r?\n/)
                  .filter(Boolean)
                  .map((line, index) => (
                    <p key={index} className={index === 0 ? "font-bold text-slate-800" : undefined}>
                      {line}
                    </p>
                  ))}
              </div>
            </div>
          </section>
        </form>
      )}

      {/* TAB 4: APARIENCIA Y PALETA DE COLORES (SOLO ADMIN Y DESBLOQUEADO) */}
      {activeTab === "appearance" && canEditAppearance && (
        <div className="space-y-4">
          <section className="admin-panel p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-admin-card-border pb-3">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-admin-text flex items-center gap-2">
                  <Palette className="h-4 w-4 text-admin-brand-text" />
                  <span>Paleta de colores del sistema</span>
                </h2>
                <p className="text-xs text-admin-muted">
                  Selecciona una paleta y previsualiza los cambios en vivo antes de guardar. Al
                  guardar, se aplicará tanto en el panel administrativo como en la tienda web.
                </p>
              </div>

              {draftSettings.themePalette !== savedSnapshot.themePalette && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingSettings}
                  onClick={() =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      themePalette: savedSnapshot.themePalette,
                    }))
                  }
                  className="h-9 rounded-xl border-admin-card-border text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Restablecer sin guardar</span>
                </Button>
              )}
            </div>

            {(
              [
                { group: "principales", title: "Paletas principales" },
                { group: "tendencia", title: "Tendencia y destacadas" },
              ] as const
            ).map(({ group, title }) => (
              <div key={group} className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-admin-muted">
                  {title}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {THEME_PALETTES.filter((p) => p.group === group).map((palette) => {
                    const isSelected = draftSettings.themePalette === palette.id;
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={isSavingSettings}
                        onClick={() =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            themePalette: palette.id,
                          }))
                        }
                        className={cn(
                          "group text-left rounded-2xl border p-3.5 transition-all cursor-pointer disabled:opacity-60",
                          isSelected
                            ? "border-admin-brand bg-admin-brand-subtle ring-2 ring-admin-brand/25"
                            : "border-admin-card-border bg-admin-card-bg hover:bg-admin-raised/70"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              aria-hidden
                              className="h-5 w-5 rounded-full border border-black/10 dark:border-white/15 shadow-2xs"
                              style={{ backgroundColor: palette.sidebar }}
                              title="Barra lateral y bloques oscuros"
                            />
                            <span
                              aria-hidden
                              className="h-5 w-5 rounded-full border border-black/10 dark:border-white/15 shadow-2xs"
                              style={{ backgroundColor: palette.swatch }}
                              title="Color principal"
                            />
                            <span
                              aria-hidden
                              className="h-5 w-5 rounded-full border border-black/10 dark:border-white/15 shadow-2xs"
                              style={{ backgroundColor: palette.accent }}
                              title="Acento / CTA"
                            />
                          </div>

                          {isSelected ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-admin-brand px-2 py-0.5 text-[10px] font-bold text-admin-on-solid">
                              <Check className="h-3 w-3" />
                              <span>Activa</span>
                            </span>
                          ) : (
                            <span className="text-[11px] font-medium text-admin-muted opacity-0 group-hover:opacity-100 transition-opacity">
                              Previsualizar
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-semibold text-admin-text">{palette.name}</p>
                        <p className="text-[11px] text-admin-muted mt-0.5 leading-snug">
                          {palette.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="rounded-xl border border-admin-card-border bg-admin-raised/60 p-3.5 flex items-start gap-2.5 text-xs text-admin-muted leading-relaxed">
              <Info className="h-4 w-4 text-admin-brand-text shrink-0 mt-0.5" />
              <span>
                Al guardar, la paleta elegida se aplicará automáticamente en toda la tienda pública
                y el panel administrativo (modo claro y oscuro). Si deseas fijar esta paleta de
                forma permanente para el cliente, configura{" "}
                <code className="font-mono font-semibold text-admin-text">
                  LOCK_THEME_SETTINGS=true
                </code>{" "}
                en las variables de entorno del servidor.
              </span>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: CAJAS FÍSICAS */}
      {activeTab === "registers" && (
        <section className="admin-panel p-5 sm:p-6 space-y-5" aria-label="Cajas físicas">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-admin-text flex items-center gap-2">
                <Store className="h-4 w-4 text-admin-brand-text" />
                Cajas físicas y terminales POS
              </h2>
              <p className="text-xs text-admin-muted mt-0.5">
                {summary.activeCount} {summary.activeCount === 1 ? "activa" : "activas"} ·{" "}
                {summary.archivedCount} {summary.archivedCount === 1 ? "archivada" : "archivadas"} ·{" "}
                {summary.openShiftsCount}{" "}
                {summary.openShiftsCount === 1 ? "turno abierto" : "turnos abiertos"}
              </p>
            </div>

            <Button
              type="button"
              onClick={openCreateModal}
              className="h-10 px-4 rounded-xl bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid text-xs font-bold gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva caja física</span>
            </Button>
          </div>

          <div className="admin-segments">
            <button
              type="button"
              onClick={() => setFilter("active")}
              aria-pressed={filter === "active"}
              className="admin-segment"
            >
              <span>Activas ({summary.activeCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter("archived")}
              aria-pressed={filter === "archived"}
              className="admin-segment"
            >
              <span>Archivadas ({summary.archivedCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilter("all")}
              aria-pressed={filter === "all"}
              className="admin-segment"
            >
              <span>Todas ({summary.totalCount})</span>
            </button>
          </div>

          <div className="rounded-xl border border-admin-card-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-admin-card-border bg-admin-raised text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Caja</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Historial</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-admin-card-border text-admin-secondary">
                  {isLoading ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-slate-400">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-admin-brand-text" />
                        Cargando terminales registradas...
                      </td>
                    </tr>
                  ) : filteredRegisters.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-12 text-slate-400">
                        {filter === "archived"
                          ? "No hay cajas archivadas."
                          : "No hay cajas físicas en esta vista."}
                      </td>
                    </tr>
                  ) : (
                    filteredRegisters.map((reg) => (
                      <tr key={reg.id} className="hover:bg-admin-raised/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-admin-text">{reg.name}</div>
                          <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="font-mono font-semibold text-admin-brand-text">
                              {reg.code}
                            </span>
                            <span>·</span>
                            <span>{reg.location || "Sin ubicación"}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {reg.hasOpenShift ? (
                            <div>
                              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                Turno abierto
                              </span>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {reg.openShiftNumber} · {reg.openShiftCashier}
                              </p>
                            </div>
                          ) : reg.isActive ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              Activa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              Archivada
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right font-medium text-admin-text">
                          {reg.shiftsCount} {reg.shiftsCount === 1 ? "turno" : "turnos"}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              aria-label={`Acciones para ${reg.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-admin-card-border text-admin-secondary hover:bg-admin-raised cursor-pointer"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="w-56 bg-admin-card-bg text-admin-text border border-admin-card-border"
                            >
                              <DropdownMenuItem
                                onClick={() => openEditModal(reg)}
                                className="text-xs cursor-pointer"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                                <span>Editar / Renombrar</span>
                              </DropdownMenuItem>

                              {reg.isActive ? (
                                <DropdownMenuItem
                                  disabled={reg.hasOpenShift}
                                  onClick={() => {
                                    if (!reg.hasOpenShift) setArchiveTarget(reg);
                                  }}
                                  className="text-xs cursor-pointer"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                  <span>
                                    {reg.hasOpenShift ? "Archivar (turno abierto)" : "Archivar caja"}
                                  </span>
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem
                                  onClick={() => void handleRestoreRegister(reg)}
                                  className="text-xs cursor-pointer"
                                >
                                  <ArchiveRestore className="h-3.5 w-3.5" />
                                  <span>Restaurar caja</span>
                                </DropdownMenuItem>
                              )}

                              {reg.canDelete && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setDeleteTarget(reg)}
                                    className="text-xs cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Eliminar definitivamente</span>
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-admin-muted">
            Puedes renombrar cualquier caja en todo momento. Solo las cajas sin turnos registrados
            se pueden eliminar; las que ya tienen historial se archivan para conservar intacta la
            auditoría contable.
          </p>
        </section>
      )}

      {/* Modal Crear / Editar Caja Física */}
      <Dialog
        open={formModalOpen}
        onOpenChange={(open) => {
          setFormModalOpen(open);
          if (!open) setEditingRegister(null);
        }}
      >
        <DialogContent className="sm:max-w-md admin-panel p-6">
          <DialogHeader className="pb-3 border-b border-admin-card-border">
            <DialogTitle className="text-lg font-semibold text-admin-text flex items-center gap-2">
              <Store className="h-5 w-5 text-admin-brand-text" />
              {editingRegister ? "Editar Caja Física" : "Nueva Caja Física"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {editingRegister
                ? "Actualiza el nombre, código o ubicación de esta terminal sin afectar sus turnos registrados."
                : "Registra una terminal física para habilitar un nuevo punto de cobro en Cajas."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRegister} className="space-y-4 pt-3 text-xs">
            <div className="space-y-1.5">
              <label htmlFor="register-name-input" className="text-xs font-bold text-admin-secondary">
                Nombre de la caja
              </label>
              <Input
                id="register-name-input"
                value={registerName}
                onChange={(e) => setRegisterName(e.target.value)}
                placeholder="Ej. Caja Principal - Mostrador"
                maxLength={80}
                className="h-10 text-xs rounded-xl border-admin-card-border"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="register-code-input" className="text-xs font-bold text-admin-secondary">
                  Código identificador
                </label>
                <Input
                  id="register-code-input"
                  value={registerCode}
                  onChange={(e) => setRegisterCode(e.target.value.toUpperCase())}
                  placeholder="POS-01"
                  maxLength={20}
                  className="h-10 text-xs font-mono font-bold rounded-xl border-admin-card-border uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-location-input" className="text-xs font-bold text-admin-secondary">
                  Ubicación (opcional)
                </label>
                <Input
                  id="register-location-input"
                  value={registerLocation}
                  onChange={(e) => setRegisterLocation(e.target.value)}
                  placeholder="Ej. Salón Principal"
                  maxLength={120}
                  className="h-10 text-xs rounded-xl border-admin-card-border"
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-admin-card-border gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingForm}
                onClick={() => setFormModalOpen(false)}
                className="rounded-xl h-10 text-xs font-bold border-admin-card-border"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSavingForm}
                className="rounded-xl h-10 text-xs font-bold bg-admin-brand hover:bg-admin-brand-hover text-admin-on-solid gap-1.5 cursor-pointer"
              >
                {isSavingForm ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>{editingRegister ? "Guardar cambios" : "Crear caja física"}</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Confirmar Archivo */}
      <Dialog open={!!archiveTarget} onOpenChange={(open) => !open && setArchiveTarget(null)}>
        <DialogContent className="sm:max-w-md admin-panel p-6">
          <DialogHeader className="pb-3 border-b border-admin-card-border">
            <DialogTitle className="text-base font-semibold text-admin-text flex items-center gap-2">
              <Archive className="h-4 w-4 text-amber-500" />
              Archivar caja física
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {archiveTarget?.name} ({archiveTarget?.code})
            </DialogDescription>
          </DialogHeader>

          <p className="text-xs text-admin-secondary py-2 leading-relaxed">
            Al archivarla dejará de aparecer en <strong>Cajas y turnos</strong> para abrir nuevas
            jornadas, pero conservará intactos todos sus arqueos históricos y su registro en{" "}
            <strong>Ventas del día</strong>. Podrás restaurarla cuando quieras.
          </p>

          <DialogFooter className="pt-2 border-t border-admin-card-border gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isArchiving}
              onClick={() => setArchiveTarget(null)}
              className="rounded-xl h-9 text-xs font-bold border-admin-card-border"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isArchiving}
              onClick={handleConfirmArchive}
              className="rounded-xl h-9 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
            >
              {isArchiving ? "Archivando..." : "Archivar caja"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Confirmar Eliminación Definitiva */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md admin-panel p-6">
          <DialogHeader className="pb-3 border-b border-admin-card-border">
            <DialogTitle className="text-base font-semibold text-admin-text flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-rose-500" />
              Eliminar caja definitivamente
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {deleteTarget?.name} ({deleteTarget?.code})
            </DialogDescription>
          </DialogHeader>

          <p className="text-xs text-admin-secondary py-2 leading-relaxed">
            Esta caja no tiene turnos ni movimientos registrados, por lo que puedes eliminarla por
            completo. Esta acción no se puede deshacer.
          </p>

          <DialogFooter className="pt-2 border-t border-admin-card-border gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl h-9 text-xs font-bold border-admin-card-border"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="rounded-xl h-9 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              {isDeleting ? "Eliminando..." : "Eliminar caja"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
