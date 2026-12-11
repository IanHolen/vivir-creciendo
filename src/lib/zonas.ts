/**
 * Conversión de horarios entre zonas (fundadoras, dic-2026): "nosotras
 * cargamos la hora en la zona de un país; ¿cómo hace cada persona para saber
 * a qué hora es en el suyo?". Módulo puro: sirve en servidor (correos) y en
 * el navegador (<HoraLocal/>).
 */

/** Ciudades de referencia que se listan en los correos. */
export const CIUDADES_REFERENCIA: { zona: string; label: string }[] = [
  { zona: "America/Mexico_City", label: "Ciudad de México" },
  { zona: "America/Argentina/Buenos_Aires", label: "Buenos Aires" },
  { zona: "America/Bogota", label: "Bogotá / Lima" },
  { zona: "America/Santiago", label: "Santiago" },
  { zona: "America/New_York", label: "Nueva York / Miami" },
  { zona: "America/Los_Angeles", label: "Los Ángeles" },
  { zona: "Europe/Madrid", label: "Madrid" },
];

/** Desfase (ms) de `zona` respecto de UTC en el instante dado. */
function desfase(instante: number, zona: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instante));
  const v = (t: string) => Number(partes.find((p) => p.type === t)?.value ?? 0);
  const comoUtc = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour") % 24, v("minute"), v("second"));
  return comoUtc - instante;
}

/**
 * "2026-11-05T16:00:00" (hora de pared en `zona`) → instante real.
 * Devuelve null si el texto no tiene forma de fecha.
 */
export function instanteDe(horaLocal: string, zona: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(horaLocal);
  if (!m) return null;
  const pared = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // Dos pasadas: la primera estima el desfase, la segunda lo corrige si el
  // instante cae del otro lado de un cambio de horario.
  let t = pared - desfase(pared, zona);
  t = pared - desfase(t, zona);
  return new Date(t);
}

/** "13:00" en la zona indicada. */
export function horaEn(instante: Date, zona: string): string {
  return new Intl.DateTimeFormat("es", { timeZone: zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(instante);
}

/** "miércoles 10 de diciembre, 13:00" en la zona indicada. */
export function fechaHoraEn(instante: Date, zona: string): string {
  return new Intl.DateTimeFormat("es", {
    timeZone: zona,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(instante);
}

/** Nombre legible de una zona IANA ("America/Mexico_City" → "Mexico City"). */
export function nombreZona(zona: string): string {
  const ciudad = CIUDADES_REFERENCIA.find((c) => c.zona === zona);
  if (ciudad) return ciudad.label;
  return zona.split("/").pop()?.replace(/_/g, " ") ?? zona;
}

/** Líneas "Ciudad de México 10:00 · Buenos Aires 13:00 · …" para el correo. */
export function horariosReferencia(instante: Date, zonaBase: string): string[] {
  const vistas = new Set<string>();
  const out: string[] = [];
  for (const c of [{ zona: zonaBase, label: nombreZona(zonaBase) }, ...CIUDADES_REFERENCIA]) {
    const h = horaEn(instante, c.zona);
    const clave = `${c.label}|${h}`;
    if (vistas.has(c.zona) || vistas.has(clave)) continue;
    vistas.add(c.zona);
    vistas.add(clave);
    out.push(`${c.label} ${h}`);
  }
  return out;
}
