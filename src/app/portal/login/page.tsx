import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getDemoLoginOptions } from "@/lib/auth/demo-login";
import { getCurrentUser } from "@/lib/auth/session";
import { PortalLoginForm } from "./login-form";

async function PortalLoginLoader() {
  await connection();
  const user = await getCurrentUser();
  if (user) {
    const target =
      user.role === "cashier"
        ? "/portal/ventas"
        : user.role === "warehouse"
          ? "/portal/inventario"
          : "/portal";
    redirect(target);
  }
  return <PortalLoginForm demo={getDemoLoginOptions()} />;
}

export default function PortalLoginPage() {
  return (
    <Suspense fallback={null}>
      <PortalLoginLoader />
    </Suspense>
  );
}
