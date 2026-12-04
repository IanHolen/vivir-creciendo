import AuthShell, {
  authInputClass,
  authLabelClass,
  authButtonClass,
} from "@/components/AuthShell";
import Link from "next/link";
import { updatePassword } from "@/lib/auth-actions";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Nueva contraseña — Vivir Creciendo",
};

export default async function NuevaPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  // Sin sesión de recuperación no hay a quién cambiarle la contraseña: el
  // enlace venció o se abrió en otro navegador. Mejor decirlo que fallar al
  // guardar.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <AuthShell
        title="Nueva contraseña"
        error="Este enlace ya no es válido o se abrió en otro navegador. Pide uno nuevo y ábrelo desde el mismo dispositivo."
        footer={
          <p>
            <Link href="/recuperar" className="text-vc-blue-dark/70 hover:text-vc-orange hover:underline">
              Pedir un enlace nuevo
            </Link>
          </p>
        }
      >
        <div />
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Nueva contraseña"
      subtitle={`Escribe tu nueva contraseña para ${user.email}.`}
      error={error}
    >
      <form action={updatePassword} className="mt-8 space-y-6">
        {/* El navegador necesita el usuario junto a la contraseña nueva para
            ofrecer guardarla. */}
        <input type="hidden" name="username" autoComplete="username" value={user.email ?? ""} readOnly />
        <div>
          <label htmlFor="password" className={authLabelClass}>
            Nueva contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Al menos 6 caracteres"
            className={authInputClass}
          />
        </div>

        <button type="submit" className={authButtonClass}>
          Guardar contraseña
        </button>
      </form>
    </AuthShell>
  );
}
