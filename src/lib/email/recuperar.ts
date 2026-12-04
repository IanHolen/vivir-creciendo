import "server-only";
import { armarHtml, boton, enviarCorreo, parrafo } from "@/lib/email/plantilla";

/**
 * Correo de recuperación de contraseña (dic-2026). Lo mandamos nosotros con
 * la plantilla de la comunidad (y no el SMTP de Supabase): el enlace lo
 * genera el servidor con la clave de administración y vence en una hora.
 */
export async function enviarRecuperacion(input: {
  to: string;
  nombre: string | null;
  url: string;
}): Promise<boolean> {
  const subject = "Crea tu nueva contraseña de Vivir Creciendo";
  const lineas = [
    input.nombre ? `Hola, ${input.nombre}:` : "Hola:",
    "Recibimos un pedido para cambiar la contraseña de tu cuenta en Vivir Creciendo.",
    "Toca el botón y escribe la contraseña nueva. El enlace sirve durante una hora y una sola vez.",
    "Si no pediste este cambio, puedes ignorar este correo: tu contraseña sigue igual.",
  ];
  const html = armarHtml({
    subject,
    etiqueta: "Tu cuenta",
    titulo: "Nueva contraseña",
    preheader: "Toca el botón para elegir tu contraseña nueva.",
    cuerpo: lineas.map(parrafo).join("") + boton("Crear mi nueva contraseña", input.url),
  });
  return enviarCorreo({
    to: input.to,
    subject,
    html,
    text: lineas.join("\n\n") + `\n\nCrear mi nueva contraseña: ${input.url}`,
  });
}
