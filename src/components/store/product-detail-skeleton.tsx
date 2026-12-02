export function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen bg-store-surface/65 md:bg-store-bg font-store flex flex-col pb-28 md:pb-0">
      {/* Header placeholder */}
      <div className="h-14 md:h-[68px] bg-store-ink-soft" />
      <div className="hidden md:block h-11 bg-store-ink" />

      {/* Breadcrumb placeholder desktop */}
      <div className="hidden md:block border-b border-store-border bg-white py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1380px] mx-auto flex items-center gap-2">
          <div className="h-3 w-12 rounded bg-store-surface animate-pulse" />
          <div className="h-3 w-3 rounded bg-store-surface animate-pulse" />
          <div className="h-3 w-16 rounded bg-store-surface animate-pulse" />
          <div className="h-3 w-3 rounded bg-store-surface animate-pulse" />
          <div className="h-3 w-32 rounded bg-store-surface animate-pulse" />
        </div>
      </div>

      {/* Ficha principal skeleton */}
      <main className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-0 md:py-10 flex-1 space-y-8 md:space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-8 lg:gap-12 items-start">
          {/* Izquierda: galería 1:1 + miniaturas */}
          <div className="min-w-0 space-y-3">
            <div className="-mx-4 sm:-mx-6 md:mx-0 aspect-square md:rounded-3xl bg-store-surface border border-store-border/60 animate-pulse" />
            <div className="hidden md:flex items-center gap-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="size-16 rounded-2xl bg-store-surface border border-store-border/60 animate-pulse"
                />
              ))}
            </div>
          </div>

          {/* Derecha: detalles del producto */}
          <div className="min-w-0 -mx-4 sm:-mx-6 md:mx-0 -mt-6 md:mt-0 relative z-10">
            <div className="rounded-t-[28px] bg-white p-5 space-y-5 md:rounded-none md:p-0 md:bg-transparent">
              <div className="h-3 w-24 rounded bg-store-surface animate-pulse" />

              <div className="space-y-2">
                <div className="h-7 w-4/5 rounded-lg bg-store-surface animate-pulse" />
                <div className="h-7 w-1/2 rounded-lg bg-store-surface animate-pulse" />
              </div>

              <div className="space-y-2">
                <div className="h-3.5 w-full rounded bg-store-surface animate-pulse" />
                <div className="h-3.5 w-5/6 rounded bg-store-surface animate-pulse" />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="h-9 w-36 rounded-xl bg-store-surface animate-pulse" />
                <div className="h-6 w-20 rounded-full bg-store-surface animate-pulse" />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-store-border/60">
                <div className="h-3 w-20 rounded bg-store-surface animate-pulse" />
                <div className="flex items-center gap-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="size-11 rounded-full bg-store-surface animate-pulse"
                    />
                  ))}
                </div>
              </div>

              <div className="h-14 rounded-2xl bg-store-surface/80 animate-pulse" />

              <div className="hidden md:grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                <div className="h-12 rounded-full bg-store-surface animate-pulse" />
                <div className="h-12 rounded-full bg-store-surface animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        {/* Slider "También te puede interesar" */}
        <section className="space-y-4">
          <div className="h-6 w-56 rounded-lg bg-store-surface animate-pulse" />
          <div className="flex gap-3 sm:gap-5 overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="w-44 sm:w-56 md:w-64 shrink-0 rounded-3xl bg-white border border-store-border/60 p-3 space-y-2.5"
              >
                <div className="aspect-square rounded-2xl bg-store-surface animate-pulse" />
                <div className="h-3.5 w-3/4 rounded bg-store-surface animate-pulse" />
                <div className="h-4 w-1/3 rounded bg-store-surface animate-pulse" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
