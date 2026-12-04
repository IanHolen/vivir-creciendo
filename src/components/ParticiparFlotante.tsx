"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Botón flotante "Quisiera participar" (fundadoras, dic-2026): acompaña al
 * visitante mientras baja por la portada y lleva a la membresía.
 *
 * Aparece después de pasar el Hero (ahí ya hay un botón igual) y se esconde
 * cuando el bloque final de membresía/CTA está a la vista, para no tapar
 * los botones de las tarjetas. Va abajo a la izquierda; abajo a la derecha
 * queda libre para WhatsApp.
 */
export default function ParticiparFlotante() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.querySelector("#main-content section");
    const fin = document.getElementById("contacto");
    let pasoHero = false;
    let finALaVista = false;
    const pinta = () => setVisible(pasoHero && !finALaVista);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) pasoHero = !e.isIntersecting && e.boundingClientRect.top < 0;
        if (e.target === fin) finALaVista = e.isIntersecting;
      }
      pinta();
    });
    if (hero) io.observe(hero);
    if (fin) io.observe(fin);
    return () => io.disconnect();
  }, []);

  return (
    <Link
      href="/membresia"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-6 left-4 sm:left-6 z-40 inline-flex items-center gap-2 min-h-[52px] px-5 rounded-full bg-vc-orange hover:bg-vc-orange-light text-white text-base sm:text-lg font-semibold shadow-xl transition-all duration-300 focus-visible:ring-4 focus-visible:ring-vc-blue/50 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      Quisiera participar
      <ArrowRight className="w-5 h-5" aria-hidden="true" />
    </Link>
  );
}
