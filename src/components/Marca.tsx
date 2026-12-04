/**
 * Resalta "Vivir Creciendo" en naranja dentro de un texto (fundadoras,
 * dic-2026): "todos los Vivir Creciendo en naranja". Respeta mayúsculas o
 * minúsculas tal como vengan en el texto.
 */
export default function Marca({ texto }: { texto: string }) {
  const partes = texto.split(/(vivir creciendo)/i);
  return (
    <>
      {partes.map((parte, i) =>
        /^vivir creciendo$/i.test(parte) ? (
          <span key={i} className="text-vc-orange">
            {parte}
          </span>
        ) : (
          <span key={i}>{parte}</span>
        )
      )}
    </>
  );
}
