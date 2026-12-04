import { StorePage } from "@/components/store/store-page";
import { StorefrontGate } from "@/components/store/storefront-gate";
import { CartContents } from "@/components/layout/store-cart-sheet";

export default function CarritoPage() {
  return (
    <StorefrontGate>
      <StorePage>
        <h1 className="store-title mb-6 sm:mb-8">Tu carrito</h1>
        <div className="max-w-3xl overflow-hidden bg-white border border-store-border/80 rounded-3xl shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <CartContents variant="page" />
        </div>
      </StorePage>
    </StorefrontGate>
  );
}
