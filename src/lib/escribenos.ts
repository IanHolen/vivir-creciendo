import { siteConfig } from "@/lib/content";

/** Borrador de correo a la dirección oficial, con asunto (y cuerpo) opcional. */
export function mailtoEscribenos(asunto?: string, cuerpo?: string): string {
  const params = new URLSearchParams();
  if (asunto) params.set("subject", asunto);
  if (cuerpo) params.set("body", cuerpo);
  const q = params.toString().replace(/\+/g, "%20");
  return `mailto:${siteConfig.email}${q ? `?${q}` : ""}`;
}

/** Redactar en Gmail web, para quien no tiene programa de correo configurado. */
export function gmailEscribenos(asunto?: string, cuerpo?: string): string {
  const params = new URLSearchParams({ view: "cm", fs: "1", to: siteConfig.email });
  if (asunto) params.set("su", asunto);
  if (cuerpo) params.set("body", cuerpo);
  return `https://mail.google.com/mail/?${params.toString()}`;
}
