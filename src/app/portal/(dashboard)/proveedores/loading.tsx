import { Skeleton } from "@/components/ui/skeleton";

export default function ProveedoresLoading() {
  return (
    <div
      className="space-y-6 max-w-7xl mx-auto pb-16"
      role="status"
      aria-label="Cargando proveedores"
    >
      <div className="admin-page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44 max-w-full bg-admin-raised" />
          <Skeleton className="h-4 w-72 max-w-full bg-admin-raised" />
        </div>

        <Skeleton className="h-10 w-44 rounded-xl bg-admin-raised shrink-0" />
      </div>

      <section className="admin-metrics" aria-label="Cargando indicadores de proveedores">
        {[1, 2, 3, 4].map((metric) => (
          <div key={metric} className="admin-metric">
            <Skeleton className="h-4 w-28 max-w-full bg-admin-card-border" />
            <Skeleton className="h-7 w-28 max-w-full bg-admin-card-border" />
            <Skeleton className="h-3 w-36 max-w-full bg-admin-card-border" />
          </div>
        ))}
      </section>

      <div className="admin-panel p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <Skeleton className="h-11 flex-1 rounded-xl bg-admin-raised" />
          <Skeleton className="h-10 w-64 max-w-full rounded-xl bg-admin-raised" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((card) => (
          <div key={card} className="admin-panel p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-5 w-40 bg-admin-card-border" />
                <Skeleton className="h-3.5 w-28 bg-admin-raised" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full bg-admin-raised" />
            </div>
            <div className="space-y-2 pt-2 border-t border-admin-card-border">
              <Skeleton className="h-3.5 w-44 bg-admin-raised" />
              <Skeleton className="h-3.5 w-36 bg-admin-raised" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
