import type { Metadata } from "next";
import { getCachedStoreSettings } from "@/lib/store-settings-server";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedStoreSettings();
  const adminIcon = settings.adminLogoUrl || "/brand-admin-logo.svg";

  return {
    title: `${settings.storeName} | Panel de administración`,
    icons: {
      icon: adminIcon,
      apple: adminIcon,
    },
  };
}

export default function PortalRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
