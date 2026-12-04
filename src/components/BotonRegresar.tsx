"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * "Regresar": vuelve a la página anterior del historial (fundadoras,
 * dic-2026: "que te regrese a donde estabas"). Si la persona llegó por un
 * enlace directo y no hay página anterior del sitio, va a la portada.
 */
export default function BotonRegresar({ className = "", children = "Regresar" }: { className?: string; children?: React.ReactNode }) {
  const router = useRouter();
  const volver = () => {
    const vieneDelSitio =
      typeof document !== "undefined" && document.referrer && new URL(document.referrer).origin === window.location.origin;
    if (window.history.length > 1 && vieneDelSitio) router.back();
    else router.push("/");
  };
  return (
    <button type="button" onClick={volver} className={className}>
      <ArrowLeft className="w-5 h-5" aria-hidden="true" />
      {children}
    </button>
  );
}
