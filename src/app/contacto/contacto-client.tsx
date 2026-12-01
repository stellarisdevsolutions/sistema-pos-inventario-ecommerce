"use client";

import { useState } from "react";
import { StorePage } from "@/components/store/store-page";
import { useStoreSettings } from "@/context/store-settings-context";

export function ContactoClient() {
  const { settings } = useStoreSettings();
  const [message, setMessage] = useState("");
  const phone = settings.storePhone.trim();
  const email = settings.storeEmail.trim();
  const address = settings.storeAddress.trim();
  const whatsapp = settings.storeWhatsapp.replace(/\D/g, "");

  return (
    <StorePage>
      <h1 className="store-title">Contacto</h1>
      <div className="mt-9 grid gap-10 md:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">{settings.storeName}</h2>
          {phone && (
            <p>
              <a
                className="store-text-action"
                href={`tel:${phone.replace(/[^+\d]/g, "")}`}
              >
                {phone}
              </a>
            </p>
          )}
          {email && (
            <p>
              <a className="store-text-action" href={`mailto:${email}`}>
                {email}
              </a>
            </p>
          )}
          {address && <address>{address}</address>}
          {!whatsapp && !phone && !email && !address && (
            <p>La tienda aún no ha publicado sus datos de contacto.</p>
          )}
        </section>
        {whatsapp && (
          <section className="space-y-4 rounded-xl bg-store-surface p-6">
            <h2 className="text-2xl font-semibold">Consultar por WhatsApp</h2>
            <label htmlFor="consulta" className="block">
              Tu consulta
            </label>
            <textarea
              id="consulta"
              value={message}
              maxLength={1500}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="w-full rounded-md border border-store-border bg-store-bg p-3"
            />
            <a
              className="store-button"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(message.trim() || `Hola, ${settings.storeName}.`)}`}
            >
              Abrir WhatsApp →
            </a>
            <p className="text-sm text-store-muted">
              Puedes revisar y enviar el mensaje en WhatsApp.
            </p>
          </section>
        )}
      </div>
    </StorePage>
  );
}
