import { Skeleton } from "@/components/ui/skeleton";

export default function InformeComprasLoading() {
  return (
    <div
      className="space-y-6 max-w-7xl mx-auto pb-16"
      role="status"
      aria-label="Cargando compras y devoluciones"
    >
      <div className="admin-page-header flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-admin-card-border">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56 max-w-full bg-admin-raised" />
          <Skeleton className="h-4 w-80 max-w-full bg-admin-raised" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-64 rounded-xl bg-admin-raised" />
          <Skeleton className="h-9 w-56 rounded-xl bg-admin-raised" />
          <Skeleton className="h-9 w-9 rounded-xl bg-admin-raised" />
          <Skeleton className="h-9 w-36 rounded-xl bg-admin-raised" />
        </div>
      </div>

      <div className="admin-kpi-grid">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="admin-financial-card admin-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-32 bg-admin-card-border" />
              <Skeleton className="h-8 w-8 rounded-xl bg-admin-raised" />
            </div>
            <Skeleton className="h-7 w-36 bg-admin-card-border" />
            <div className="pt-2 border-t border-admin-card-border flex items-center justify-between">
              <Skeleton className="h-3 w-24 bg-admin-raised" />
              <Skeleton className="h-3 w-20 bg-admin-raised" />
            </div>
          </div>
        ))}
      </div>

      <div className="admin-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-56 bg-admin-card-border" />
            <Skeleton className="h-3.5 w-44 bg-admin-raised" />
          </div>
          <Skeleton className="h-4 w-32 bg-admin-raised" />
        </div>
        <Skeleton className="h-44 w-full rounded-xl bg-admin-raised" />
      </div>

      <div className="space-y-4">
        <div className="admin-segments">
          {[1, 2, 3, 4].map((tab) => (
            <Skeleton key={tab} className="h-8 w-40 rounded-lg bg-admin-raised" />
          ))}
        </div>
        <div className="admin-panel p-5">
          <Skeleton className="h-56 w-full rounded-xl bg-admin-raised" />
        </div>
      </div>
    </div>
  );
}
