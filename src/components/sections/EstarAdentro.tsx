import Image from "next/image";
import { estarAdentro } from "@/lib/content";
import { getSiteMedia } from "@/lib/media-queries";
import Marca from "@/components/Marca";

/**
 * Sección 04 — Así se vive Vivir Creciendo.
 *
 * Desde dic-2026 son tres columnas verticales con los paneles que diseñó Ale
 * (uno por actividad) y, debajo, el panel de cierre junto a la frase final.
 * Las imágenes salen de las ranuras `asi.*` (editables en /admin/multimedia)
 * y se muestran completas, sin recorte: son piezas diseñadas con texto.
 */
export default async function EstarAdentro() {
  const media = await getSiteMedia();
  const paneles = [media["asi.cine"], media["asi.caminando"], media["asi.salud"]];
  const cierre = media["asi.cierre"];

  return (
    <section className="bg-white py-20 md:py-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <h2 data-reveal className="font-(family-name:--font-display) text-3xl md:text-4xl font-black text-vc-blue text-center uppercase tracking-tight text-balance">
          <Marca texto={estarAdentro.title} />
        </h2>

        <ul className="mt-12 md:mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 lg:gap-8">
          {estarAdentro.items.map((item, i) => {
            const panel = paneles[i];
            return (
              <li
                key={item.title}
                data-reveal
                data-reveal-delay={String(i)}
                className="flex flex-col rounded-3xl bg-vc-cream overflow-hidden shadow-md vc-card-lift"
              >
                {panel?.url && (
                  <div className="relative w-full aspect-[4/5] bg-vc-orange">
                    <Image
                      src={panel.url}
                      alt={panel.alt}
                      fill
                      className="object-contain"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                )}
                <div className="p-6 md:p-7 flex-1">
                  <h3 className="font-(family-name:--font-display) text-xl md:text-2xl font-black text-vc-blue-dark uppercase tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-lg text-vc-ink/85 leading-relaxed">{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <div data-reveal className="mt-14 md:mt-20 grid grid-cols-1 md:grid-cols-5 gap-8 items-center">
          {cierre?.url && (
            <div className="md:col-span-2 relative w-full max-w-sm mx-auto aspect-[4/5] rounded-3xl overflow-hidden shadow-lg">
              <Image src={cierre.url} alt={cierre.alt} fill className="object-cover" sizes="(max-width: 768px) 100vw, 24rem" />
            </div>
          )}
          <p className="md:col-span-3 text-center md:text-left text-2xl md:text-3xl font-medium text-vc-blue-dark text-balance leading-snug">
            <Marca texto={estarAdentro.cierre} />
          </p>
        </div>
      </div>
    </section>
  );
}
