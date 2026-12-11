"use client";

import { useSyncExternalStore } from "react";
import { Globe } from "lucide-react";
import { instanteDe, fechaHoraEn, nombreZona } from "@/lib/zonas";

const nada = () => () => {};

/** Zona del navegador; null en el servidor (ahí no se sabe dónde está la persona). */
function zonaDelNavegador(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}

/**
 * Muestra la próxima sesión en la zona horaria del navegador de la persona
 * (fundadoras, dic-2026). Se resuelve en el cliente porque solo ahí se sabe
 * en qué país está quien mira; en el servidor (y sin JavaScript) no se pinta
 * nada y queda el horario tal como lo escribieron las fundadoras.
 */
export default function HoraLocal({ inicio, zona }: { inicio: string; zona: string }) {
  const zonaLocal = useSyncExternalStore(nada, zonaDelNavegador, () => null);
  const instante = instanteDe(inicio, zona);
  const texto = zonaLocal && instante ? fechaHoraEn(instante, zonaLocal) : null;

  if (!texto || !zonaLocal) return null;
  const mismaZona = zonaLocal === zona;

  return (
    <div className="flex items-start gap-3">
      <Globe className="w-6 h-6 text-vc-orange flex-shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <dt className="text-sm font-semibold uppercase tracking-wide text-vc-blue-dark/50">
          {mismaZona ? "Próxima sesión" : "En tu horario"}
        </dt>
        <dd className="mt-0.5 text-lg text-vc-blue-dark">
          <span className="capitalize">{texto}</span>
          <span className="block text-sm text-vc-ink/55">
            {mismaZona ? `Zona: ${nombreZona(zonaLocal)}` : `Según la hora de tu dispositivo (${nombreZona(zonaLocal)}). Hora original: ${nombreZona(zona)}.`}
          </span>
        </dd>
      </div>
    </div>
  );
}
