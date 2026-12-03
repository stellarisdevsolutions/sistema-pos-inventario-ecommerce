/**
 * Configuración centralizada del código de país para WhatsApp y teléfonos.
 * Lee desde la variable de entorno NEXT_PUBLIC_COUNTRY_CODE (por defecto "+591").
 */
const rawCountryDigits = (process.env.NEXT_PUBLIC_COUNTRY_CODE || "+591").replace(/\D/g, "");

export const COUNTRY_CODE_DIGITS = rawCountryDigits || "591";
export const COUNTRY_CODE = `+${COUNTRY_CODE_DIGITS}`;

/**
 * Extrae el número local quitando el prefijo de país si ya lo incluye.
 */
export function extractWhatsappLocalNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (
    digits.startsWith(COUNTRY_CODE_DIGITS) &&
    digits.length > COUNTRY_CODE_DIGITS.length
  ) {
    return digits.slice(COUNTRY_CODE_DIGITS.length);
  }
  return digits;
}

/**
 * Construye el número completo para WhatsApp a partir del input local.
 * Si el usuario pega un número con "+" o "00" y el código de país, evita duplicarlo.
 */
export function buildWhatsappFromLocalInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";

  if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
    if (trimmed.startsWith("00") && digits.startsWith("00")) {
      digits = digits.slice(2);
    }
    if (
      digits.startsWith(COUNTRY_CODE_DIGITS) &&
      digits.length > COUNTRY_CODE_DIGITS.length
    ) {
      digits = digits.slice(COUNTRY_CODE_DIGITS.length);
    }
  }

  return digits ? `${COUNTRY_CODE_DIGITS}${digits}` : "";
}

/**
 * Normaliza un número de WhatsApp asegurando el código de país al inicio (solo dígitos para wa.me).
 */
export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (
    digits.startsWith(COUNTRY_CODE_DIGITS) &&
    digits.length > COUNTRY_CODE_DIGITS.length
  ) {
    return digits;
  }
  return `${COUNTRY_CODE_DIGITS}${digits}`;
}

/**
 * Formatea el número de WhatsApp para mostrarlo con el código de país separado.
 */
export function formatWhatsappDisplay(raw: string): string {
  const local = extractWhatsappLocalNumber(raw);
  if (!local) return "";
  return `${COUNTRY_CODE} ${local}`;
}
