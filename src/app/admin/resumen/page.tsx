import {
  Users,
  CreditCard,
  CalendarCheck,
  MessageSquareQuote,
  Mail,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/admin-auth";
import { Card } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

/** Forma del JSON que devuelve admin_resumen() (migración 20261204). */
interface Resumen {
  generado: string;
  cuentas: { total: number; ultimos_30: number; ultimos_7: number; con_membresia: number; admins: number };
  suscripciones: {
    activas_mensual: number;
    activas_anual: number;
    activas_paypal: number;
    activas_mp: number;
    pendientes: number;
    canceladas_30: number;
    nuevas_30: number;
    mrr_usd: number;
    mrr_ars: number;
  };
  cobros: { total_30: Record<string, number>; total_todo: Record<string, number>; cantidad_30: number };
  inscripciones: {
    total: number;
    ultimos_30: number;
    ultimos_7: number;
    personas_distintas_30: number;
    por_actividad: { titulo: string; total: number; ultimos_30: number }[];
  };
  encuestas: { enviadas: number; respondidas: number; promedio: number | null; publicables: number; publicadas: number };
  correos: Record<string, number>;
  ultimas_cuentas: { nombre: string | null; email: string; fecha: string; miembro: boolean | null }[];
}

const CORREOS: Record<string, string> = {
  bienvenida: "Bienvenida",
  encuesta: "Encuesta",
  invitacion: "Invitación a sumarse",
  confirmacion: "Confirmación de actividad",
};

function dinero(monto: number, moneda: string) {
  return new Intl.NumberFormat("es", { style: "currency", currency: moneda, maximumFractionDigits: 0 }).format(monto);
}

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

function Stat({ value, label, hint }: { value: string | number; label: string; hint?: string }) {
  return (
    <div className="bg-vc-cream/60 rounded-2xl px-5 py-4 min-w-0">
      <p className="font-(family-name:--font-display) text-3xl font-black text-vc-blue-dark leading-none tabular-nums">{value}</p>
      <p className="mt-1.5 text-base text-vc-ink/70">{label}</p>
      {hint && <p className="text-sm text-vc-ink/50">{hint}</p>}
    </div>
  );
}

/**
 * Resumen del panel (fundadoras, dic-2026: "que tengan más métricas").
 * Todo sale de admin_resumen(): una sola consulta, solo para admins.
 */
export default async function AdminResumenPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_resumen");
  const r = (data ?? null) as Resumen | null;

  if (error || !r) {
    return (
      <p role="alert" className="mt-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-red-700">
        No se pudieron cargar las métricas{error ? `: ${error.message}` : "."}
      </p>
    );
  }

  const activas = r.suscripciones.activas_mensual + r.suscripciones.activas_anual;
  const monedas30 = Object.entries(r.cobros.total_30);
  const monedasTodo = Object.entries(r.cobros.total_todo);
  const tasaEncuestas = r.encuestas.enviadas ? Math.round((r.encuestas.respondidas / r.encuestas.enviadas) * 100) : 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-(family-name:--font-display) text-2xl md:text-3xl font-black text-vc-blue-dark uppercase tracking-tight">
            Resumen
          </h2>
          <p className="mt-1 text-base text-vc-ink/60">
            Cómo va la comunidad, en números. Actualizado al {new Date(r.generado).toLocaleString("es", { dateStyle: "long", timeStyle: "short" })}.
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card icon={Users} title="Personas" hint="Cuentas creadas en el sitio (sin contar al equipo).">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={r.cuentas.total} label="cuentas en total" />
            <Stat value={r.cuentas.con_membresia} label="con membresía activa" />
            <Stat value={r.cuentas.ultimos_30} label="nuevas en 30 días" />
            <Stat value={r.cuentas.ultimos_7} label="nuevas en 7 días" />
          </div>
        </Card>

        <Card icon={CreditCard} title="Suscripciones" hint="Las que están cobrando o en periodo de prueba.">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={activas} label="activas" hint={`${r.suscripciones.activas_mensual} mensuales · ${r.suscripciones.activas_anual} anuales`} />
            <Stat value={r.suscripciones.nuevas_30} label="nuevas en 30 días" />
            <Stat value={r.suscripciones.pendientes} label="pendientes de aprobar" hint="Empezaron el pago y no terminaron" />
            <Stat value={r.suscripciones.canceladas_30} label="canceladas en 30 días" />
          </div>
          <p className="mt-4 text-sm text-vc-ink/55">
            Por medio de pago: {r.suscripciones.activas_paypal} PayPal · {r.suscripciones.activas_mp} Mercado Pago.
          </p>
        </Card>

        <Card icon={Wallet} title="Ingresos" hint="Cobros confirmados por PayPal y Mercado Pago. Con la prueba gratis, una suscripción nueva cobra recién a los 30 días.">
          <div className="grid grid-cols-2 gap-3">
            <Stat
              value={monedas30.length ? monedas30.map(([m, v]) => dinero(v, m)).join(" + ") : "—"}
              label="cobrado en 30 días"
              hint={`${r.cobros.cantidad_30} cobro${r.cobros.cantidad_30 === 1 ? "" : "s"}`}
            />
            <Stat value={monedasTodo.length ? monedasTodo.map(([m, v]) => dinero(v, m)).join(" + ") : "—"} label="cobrado desde el inicio" />
            <Stat
              value={[r.suscripciones.mrr_usd ? dinero(r.suscripciones.mrr_usd, "USD") : null, r.suscripciones.mrr_ars ? dinero(r.suscripciones.mrr_ars, "ARS") : null].filter(Boolean).join(" + ") || "—"}
              label="ingreso mensual estimado"
              hint="Suscripciones activas: la anual cuenta como 1/12 por mes"
            />
          </div>
        </Card>

        <Card icon={CalendarCheck} title="Inscripciones a actividades">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={r.inscripciones.total} label="en total" />
            <Stat value={r.inscripciones.ultimos_30} label="en 30 días" hint={`${r.inscripciones.personas_distintas_30} personas distintas`} />
            <Stat value={r.inscripciones.ultimos_7} label="en 7 días" />
          </div>
          {r.inscripciones.por_actividad.length > 0 && (
            <table className="mt-5 w-full text-base">
              <thead>
                <tr className="text-left text-sm text-vc-ink/55">
                  <th className="font-semibold pb-2">Actividad</th>
                  <th className="font-semibold pb-2 text-right">Total</th>
                  <th className="font-semibold pb-2 text-right">30 días</th>
                </tr>
              </thead>
              <tbody>
                {r.inscripciones.por_actividad.map((a) => (
                  <tr key={a.titulo} className="border-t border-vc-cream">
                    <td className="py-2 pr-2">{a.titulo}</td>
                    <td className="py-2 text-right tabular-nums">{a.total}</td>
                    <td className="py-2 text-right tabular-nums">{a.ultimos_30}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card icon={MessageSquareQuote} title="Encuestas">
          <div className="grid grid-cols-2 gap-3">
            <Stat value={r.encuestas.enviadas} label="enviadas" />
            <Stat value={r.encuestas.respondidas} label="respondidas" hint={`${tasaEncuestas}% de respuesta`} />
            <Stat value={r.encuestas.promedio ?? "—"} label="calificación promedio" hint="de 1 a 5 estrellas" />
            <Stat value={r.encuestas.publicables} label="con permiso para publicar" hint={`${r.encuestas.publicadas} ya publicadas como voz`} />
          </div>
        </Card>

        <Card icon={Mail} title="Correos automáticos enviados">
          {Object.keys(r.correos).length === 0 ? (
            <p className="text-base text-vc-ink/60">Todavía no salió ningún correo automático.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {Object.entries(r.correos).map(([tipo, n]) => (
                <Stat key={tipo} value={n} label={CORREOS[tipo] ?? tipo} />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-6" icon={Users} title="Últimas cuentas creadas">
        {r.ultimas_cuentas.length === 0 ? (
          <p className="text-base text-vc-ink/60">Todavía no hay cuentas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-base">
              <thead>
                <tr className="text-left text-sm text-vc-ink/55">
                  <th className="font-semibold pb-2">Nombre</th>
                  <th className="font-semibold pb-2">Correo</th>
                  <th className="font-semibold pb-2">Fecha</th>
                  <th className="font-semibold pb-2">Membresía</th>
                </tr>
              </thead>
              <tbody>
                {r.ultimas_cuentas.map((c) => (
                  <tr key={c.email} className="border-t border-vc-cream">
                    <td className="py-2 pr-3">{c.nombre ?? <span className="text-vc-ink/40">Sin nombre</span>}</td>
                    <td className="py-2 pr-3 break-all">{c.email}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{fecha(c.fecha)}</td>
                    <td className="py-2">{c.miembro ? <span className="text-green-700 font-semibold">Activa</span> : <span className="text-vc-ink/50">Sin membresía</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
