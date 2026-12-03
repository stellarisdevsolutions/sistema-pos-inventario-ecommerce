import { Skeleton } from "@/components/ui/skeleton";

export default function ReportesLoading() {
  return (
    <div
      className="space-y-6 max-w-7xl mx-auto pb-16"
      role="status"
      aria-label="Cargando ventas del día"
    >
      <div className="admin-page-header flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-admin-card-border">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-44 max-w-full bg-admin-raised" />
            <Skeleton className="h-4 w-16 bg-admin-raised rounded-full" />
          </div>
          <Skeleton className="h-4 w-64 max-w-full bg-admin-raised" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-28 rounded-xl bg-admin-raised" />
          <Skeleton className="h-8 w-36 rounded-xl bg-admin-raised" />
          <Skeleton className="h-9 w-9 rounded-xl bg-admin-raised" />
          <Skeleton className="h-9 w-28 rounded-xl bg-admin-raised" />
          <Skeleton className="h-9 w-36 rounded-xl bg-admin-raised" />
        </div>
      </div>

      <div className="admin-kpi-grid">
        {[1, 2, 3, 4].map((card) => (
          <div key={card} className="admin-financial-card admin-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-28 bg-admin-card-border" />
              <Skeleton className="h-8 w-8 rounded-xl bg-admin-raised" />
            </div>
            <Skeleton className="h-7 w-32 bg-admin-card-border" />
            <div className="pt-2 border-t border-admin-card-border flex items-center justify-between">
              <Skeleton className="h-3 w-24 bg-admin-raised" />
              <Skeleton className="h-3 w-16 bg-admin-raised" />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="admin-segments">
          {[1, 2, 3, 4, 5].map((tab) => (
            <Skeleton key={tab} className="h-8 w-36 rounded-lg bg-admin-raised" />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((panel) => (
            <div key={panel} className="admin-panel p-5 space-y-3">
              <Skeleton className="h-5 w-48 bg-admin-card-border" />
              <div className="space-y-2.5 pt-1">
                {[1, 2, 3, 4].map((row) => (
                  <div
                    key={row}
                    className="flex items-center justify-between py-1.5 border-b border-admin-card-border last:border-b-0"
                  >
                    <Skeleton className="h-3.5 w-40 bg-admin-raised" />
                    <Skeleton className="h-3.5 w-20 bg-admin-card-border" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
