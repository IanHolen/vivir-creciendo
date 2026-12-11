"use client";

import { useState } from "react";
import { Mail, Copy, Check, ExternalLink } from "lucide-react";
import { siteConfig } from "@/lib/content";
import { mailtoEscribenos, gmailEscribenos } from "@/lib/escribenos";

export { mailtoEscribenos, gmailEscribenos };

/**
 * Botón "Escríbenos": abre un borrador de correo a la dirección oficial de la
 * comunidad (siteConfig.email) con asunto ya puesto.
 *
 * Pedido de las fundadoras (17-nov-2026): cada "escríbenos" / "contáctanos"
 * del sitio tiene que ser un botón que abra el correo, no un texto suelto.
 *
 * dic-2026: `mailto:` depende de que el dispositivo tenga un programa de
 * correo configurado; en una computadora que usa Gmail en el navegador no
 * pasa nada y parece roto. Por eso, al tocar, además de intentar abrir el
 * correo se despliega la dirección con "Copiar" y "Abrir en Gmail".
 */
type Variante = "relleno" | "borde" | "claro" | "enlace";

const ESTILOS: Record<Variante, string> = {
  relleno:
    "inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-vc-orange-dark text-white font-semibold text-lg hover:bg-vc-orange transition-colors focus-visible:ring-4 focus-visible:ring-vc-blue/50",
  borde:
    "inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl border-2 border-vc-blue text-vc-blue-dark font-semibold text-lg hover:bg-vc-blue/5 transition-colors focus-visible:ring-4 focus-visible:ring-vc-blue/50",
  claro:
    "inline-flex items-center justify-center gap-3 min-h-[52px] px-6 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors focus-visible:ring-4 focus-visible:ring-white text-lg",
  enlace:
    "inline-flex items-center gap-1 font-semibold text-vc-blue underline underline-offset-4 hover:text-vc-blue-dark",
};

export default function BotonEscribenos({
  asunto = "Consulta sobre Vivir Creciendo",
  cuerpo,
  variante = "borde",
  className = "",
  children = "Escríbenos",
}: {
  asunto?: string;
  cuerpo?: string;
  variante?: Variante;
  className?: string;
  children?: React.ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const mailto = mailtoEscribenos(asunto, cuerpo);
  const sobreOscuro = variante === "claro";

  // En un párrafo (Términos, Privacidad) no cabe el desplegable: el enlace
  // lleva la dirección a la vista y abre el correo.
  if (variante === "enlace") {
    return (
      <a href={mailto} className={`${ESTILOS.enlace} ${className}`.trim()}>
        {children}
      </a>
    );
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.email);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      /* el texto queda a la vista para copiarlo a mano */
    }
  };

  return (
    <span className={`inline-flex flex-col items-center gap-3 ${className}`.trim()}>
      <a
        href={mailto}
        className={ESTILOS[variante]}
        onClick={() => setAbierto(true)}
        aria-expanded={abierto}
      >
        <Mail className="w-5 h-5" aria-hidden="true" />
        {children}
      </a>
      {abierto && (
        <span
          role="status"
          className={`flex flex-col items-center gap-2 rounded-xl px-4 py-3 text-base ${
            sobreOscuro ? "bg-white/10 text-white" : "bg-vc-cream text-vc-ink"
          }`}
        >
          <span>
            Nuestro correo es <strong className="select-all break-all">{siteConfig.email}</strong>
          </span>
          <span className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={copiar}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg font-semibold ${
                sobreOscuro ? "bg-white text-vc-blue-dark" : "bg-white border border-vc-blue/30 text-vc-blue-dark"
              }`}
            >
              {copiado ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              {copiado ? "Copiado" : "Copiar correo"}
            </button>
            <a
              href={gmailEscribenos(asunto, cuerpo)}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg font-semibold ${
                sobreOscuro ? "bg-white text-vc-blue-dark" : "bg-white border border-vc-blue/30 text-vc-blue-dark"
              }`}
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              Abrir en Gmail
            </a>
          </span>
        </span>
      )}
    </span>
  );
}
