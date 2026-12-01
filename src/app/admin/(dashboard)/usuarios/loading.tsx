import { Skeleton } from "@/components/ui/skeleton";

export default function UsuariosLoading() {
  return (
    <div
      className="space-y-6 max-w-7xl mx-auto pb-10"
      role="status"
      aria-label="Cargando usuarios"
    >
      <div className="admin-page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44 max-w-full bg-admin-raised" />
          <Skeleton className="h-4 w-72 max-w-full bg-admin-raised" />
        </div>

        <Skeleton className="h-10 w-36 rounded-xl bg-admin-raised self-start sm:self-auto" />
      </div>

      <section className="admin-metrics" aria-label="Cargando indicadores de usuarios">
        {[1, 2, 3, 4].map((metric) => (
          <div key={metric} className="admin-metric">
            <Skeleton className="h-4 w-28 max-w-full bg-admin-card-border" />
            <Skeleton className="h-7 w-16 max-w-full bg-admin-card-border" />
            <Skeleton className="h-3 w-36 max-w-full bg-admin-card-border" />
          </div>
        ))}
      </section>

      <div className="admin-panel p-4 flex flex-col sm:flex-row items-center gap-3">
        <Skeleton className="h-10 flex-1 w-full rounded-xl bg-admin-raised" />
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Skeleton className="h-10 w-44 rounded-xl bg-admin-raised" />
          <Skeleton className="h-10 w-10 rounded-xl bg-admin-raised" />
        </div>
      </div>

      <div className="admin-panel overflow-hidden p-4 space-y-3">
        {[1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            className="flex items-center justify-between gap-4 py-3 border-b border-admin-card-border last:border-b-0"
          >
            <div className="flex items-center gap-2.5 flex-1">
              <Skeleton className="h-8 w-8 rounded-full bg-admin-card-border shrink-0" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36 bg-admin-card-border" />
                <Skeleton className="h-3 w-48 bg-admin-raised" />
              </div>
            </div>
            <Skeleton className="h-4 w-28 bg-admin-raised hidden sm:block" />
            <Skeleton className="h-7 w-16 rounded-lg bg-admin-raised" />
          </div>
        ))}
      </div>
    </div>
  );
}
