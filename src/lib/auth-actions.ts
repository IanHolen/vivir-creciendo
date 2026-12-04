"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { destinoSeguro } from "@/lib/safe-redirect";
import { createAdminClient } from "@/lib/supabase/admin";
import { enviarRecuperacion } from "@/lib/email/recuperar";
import { siteUrl } from "@/lib/email/plantilla";

/**
 * Acciones de sesión (Supabase Auth email+password — contrato back f661857c).
 */

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = destinoSeguro(formData.get("next"));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(
      "/login?error=" +
        encodeURIComponent("Correo o contraseña incorrectos. Intenta de nuevo.") +
        (next !== "/" ? "&next=" + encodeURIComponent(next) : "")
    );
  }

  // Vuelve de donde vino — por ejemplo, a la ficha de la actividad en la que
  // pulsó "inscribirme". Sin esto quedaba siempre en la portada y perdía el
  // hilo de lo que estaba haciendo.
  redirect(next);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

/**
 * Registro de nueva cuenta (contrato back 64a815fb): Edge Function 'signup'
 * crea el usuario YA CONFIRMADO (auto-confirm, sin email — no hay SMTP propio).
 * Luego lo logueamos directo y va a la landing.
 */
export async function signup(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = destinoSeguro(formData.get("next"));
  const nextQs = next !== "/" ? "&next=" + encodeURIComponent(next) : "";

  if (password.length < 8) {
    redirect(
      "/registro?error=" +
        encodeURIComponent("La contraseña debe tener al menos 8 caracteres.") +
        nextQs
    );
  }
  // Aceptación de términos (17-nov-2026). El navegador ya la exige con
  // `required`; esto cubre el POST directo sin interfaz.
  if (formData.get("acepta") !== "on") {
    redirect(
      "/registro?error=" +
        encodeURIComponent("Para crear la cuenta hay que aceptar los términos y condiciones.") +
        nextQs
    );
  }

  const supabase = await createClient();
  // back captura el nombre desde el body (raw_user_meta_data → profiles.full_name).
  const { data, error } = await supabase.functions.invoke("signup", {
    body: { email, password, name },
  });

  if (error || !data?.ok) {
    redirect(
      "/registro?error=" +
        encodeURIComponent(friendlySignupError(await edgeErrorCode(error, data))) +
        nextQs
    );
  }

  // Auto-confirmado → login inmediato para abrir sesión.
  const { error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (loginError) {
    // La cuenta se creó; mandamos a login con aviso.
    redirect("/login?error=" + encodeURIComponent("Cuenta creada. Inicia sesión.") + nextQs);
  }

  // Si venía de /membresia, vuelve ahí a terminar de pagar.
  redirect(next);
}

/** Extrae el código de error del cuerpo de una Edge Function (non-2xx) o del data. */
async function edgeErrorCode(
  error: unknown,
  data: { error?: string } | null
): Promise<string> {
  if (data?.error) return data.error;
  const ctx = (error as { context?: { json?: () => Promise<unknown> } })?.context;
  if (ctx?.json) {
    try {
      const body = (await ctx.json()) as { error?: string };
      if (body?.error) return body.error;
    } catch {
      // ignore
    }
  }
  return (error as { message?: string })?.message ?? "";
}

/**
 * Paso 1 de recuperar: mandar el correo con el enlace (dic-2026).
 *
 * El enlace se genera acá con la clave de administración
 * (auth.admin.generateLink) y el correo sale por Resend con la plantilla de
 * la comunidad: no depende del SMTP de Supabase ni de su template. El token
 * se canjea en /auth/callback (token_hash + type=recovery) y de ahí va a
 * /recuperar/nueva con sesión de recuperación.
 *
 * Siempre se muestra "enviado", exista o no la cuenta: no revelamos qué
 * correos están registrados.
 */
export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    redirect("/recuperar?error=" + encodeURIComponent("Escribe el correo con el que te registraste."));
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
    if (!error && data?.properties?.hashed_token) {
      const base = siteUrl();
      const url =
        `${base}/auth/callback?token_hash=${encodeURIComponent(data.properties.hashed_token)}` +
        `&type=recovery&next=${encodeURIComponent("/recuperar/nueva")}`;
      const nombre =
        (data.user?.user_metadata as { full_name?: string; name?: string } | undefined)?.full_name ??
        (data.user?.user_metadata as { name?: string } | undefined)?.name ??
        null;
      const ok = await enviarRecuperacion({ to: email, nombre, url });
      if (!ok) console.error("[recuperar] no se pudo enviar el correo a", email);
    } else if (error && !/not found|no user/i.test(error.message)) {
      console.error("[recuperar] generateLink:", error.message);
    }
  } catch (e) {
    console.error("[recuperar] error inesperado:", e);
  }

  redirect("/recuperar?enviado=1");
}

/** Paso 2 de recuperar: fijar la nueva contraseña (con sesión de recovery activa). */
export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  if (password.length < 6) {
    redirect(
      "/recuperar/nueva?error=" +
        encodeURIComponent("La contraseña debe tener al menos 6 caracteres.")
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    redirect(
      "/recuperar/nueva?error=" +
        encodeURIComponent(
          "No se pudo actualizar la contraseña. El enlace pudo expirar; pide uno nuevo."
        )
    );
  }
  redirect("/perfil?ok=password");
}

function friendlySignupError(code: string): string {
  const m = code.toLowerCase();
  if (m.includes("user_already_exists") || m.includes("already"))
    return "Ya existe una cuenta con ese correo. Inicia sesión.";
  if (m.includes("weak_password") || m.includes("password"))
    return "La contraseña debe tener al menos 8 caracteres.";
  if (m.includes("invalid_email") || (m.includes("invalid") && m.includes("email")))
    return "El correo no es válido. Revísalo e intenta de nuevo.";
  if (m.includes("email_and_password_required"))
    return "Faltan datos. Completa correo y contraseña.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Demasiados intentos. Prueba de nuevo en unos minutos.";
  return "No se pudo crear la cuenta. Revisa los datos e intenta de nuevo.";
}
