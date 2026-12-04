import Link from "next/link";
import AuthShell, { authInputClass, authLabelClass, authButtonClass } from "@/components/AuthShell";
import { requestPasswordReset } from "@/lib/auth-actions";
import { siteConfig } from "@/lib/content";

export const metadata = {
  title: "Recuperar contraseña — Vivir Creciendo",
};

/**
 * Recuperar contraseña — autoservicio (dic-2026).
 * La persona escribe su correo, le llega un enlace (correo de la comunidad por
 * Resend) y en /recuperar/nueva elige la contraseña. Si algo falla, abajo
 * queda el contacto de siempre.
 */
export default async function RecuperarPage({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const enviado = sp.enviado === "1";

  return (
    <AuthShell
      title="Recuperar contraseña"
      subtitle={enviado ? undefined : "Escribe tu correo y te mandamos un enlace para crear una contraseña nueva."}
      error={sp.error}
      notice={enviado ? "Si ese correo está registrado, en unos minutos te llega un enlace para crear tu nueva contraseña. Revisa también la carpeta de correo no deseado." : undefined}
      footer={
        <p>
          <Link href="/login" className="text-vc-blue-dark/70 hover:text-vc-orange hover:underline">
            ← Volver a iniciar sesión
          </Link>
        </p>
      }
    >
      {!enviado && (
        <form action={requestPasswordReset} className="mt-8 space-y-6">
          <div>
            <label htmlFor="email" className={authLabelClass}>
              Tu correo
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="username"
              inputMode="email"
              placeholder="nombre@correo.com"
              className={authInputClass}
            />
          </div>
          <button type="submit" className={authButtonClass}>
            Enviarme el enlace
          </button>
        </form>
      )}

      <p className="mt-8 text-base text-vc-blue-dark/60 leading-relaxed text-center">
        {enviado ? "¿No te llegó? Vuelve a pedirlo en unos minutos o escríbenos a " : "¿Tienes algún problema? Escríbenos a "}
        <a
          href={`mailto:${siteConfig.email}?subject=Recuperar%20mi%20contrase%C3%B1a`}
          className="font-semibold text-vc-blue underline underline-offset-4"
        >
          {siteConfig.email}
        </a>
        {enviado && (
          <>
            {" "}
            ·{" "}
            <Link href="/recuperar" className="font-semibold text-vc-blue underline underline-offset-4">
              Pedir otro enlace
            </Link>
          </>
        )}
      </p>
    </AuthShell>
  );
}
