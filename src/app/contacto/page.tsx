import { StorefrontGate } from "@/components/store/storefront-gate";
import { ContactoClient } from "./contacto-client";

export default function ContactoPage() {
  return (
    <StorefrontGate>
      <ContactoClient />
    </StorefrontGate>
  );
}
