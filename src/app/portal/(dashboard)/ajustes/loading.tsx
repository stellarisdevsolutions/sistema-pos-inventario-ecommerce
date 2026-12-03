import { Skeleton } from "@/components/ui/skeleton";

export default function AjustesLoading() {
  return (
    <div
      className="space-y-6 max-w-6xl mx-auto pb-8"
      role="status"
      aria-label="Cargando ajustes"
    >
      <div className="admin-page-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48 max-w-full bg-admin-raised" />
          <Skeleton className="h-4 w-72 max-w-full bg-admin-raised" />
        </div>

        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-36 rounded-xl bg-admin-raised" />
          <Skeleton className="h-10 w-10 rounded-xl bg-admin-raised" />
        </div>
      </div>

      <section className="admin-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-56 bg-admin-card-border" />
            <Skeleton className="h-3.5 w-48 bg-admin-raised" />
          </div>
          <Skeleton className="h-10 w-40 rounded-xl bg-admin-raised" />
        </div>

        <div className="admin-segments">
          {[1, 2, 3].map((tab) => (
            <Skeleton key={tab} className="h-8 w-28 rounded-lg bg-admin-raised" />
          ))}
        </div>

        <div className="rounded-xl border border-admin-card-border overflow-hidden p-4 space-y-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-4 py-3 border-b border-admin-card-border last:border-b-0"
            >
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-40 bg-admin-card-border" />
                <Skeleton className="h-3 w-28 bg-admin-raised" />
              </div>
              <Skeleton className="h-4 w-20 bg-admin-raised" />
              <Skeleton className="h-8 w-8 rounded-lg bg-admin-raised" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
