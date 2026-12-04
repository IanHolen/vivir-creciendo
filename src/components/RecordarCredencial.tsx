"use client";

import { useEffect, useRef } from "react";

const CLAVE = "vc-credencial-pendiente";

/**
 * "Guardar contraseña" en el navegador (fundadoras, dic-2026).
 *
 * Los formularios de cuenta se envían con acciones de servidor (sin recargar
 * la página), y Chrome no detecta ese inicio de sesión: nunca ofrece guardar
 * la contraseña. Este componente va DENTRO del formulario de login/registro:
 * al enviarse, deja usuario y contraseña en sessionStorage, y
 * <GuardarCredencial/> (en el layout) los entrega al navegador con la API de
 * credenciales en cuanto la siguiente página confirma que hay sesión.
 * En navegadores sin esa API (Safari) no hace nada: ahí alcanza con los
 * atributos autocomplete de los campos.
 */
export default function RecordarCredencial() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onSubmit = () => {
      const id = (form.querySelector('input[name="email"]') as HTMLInputElement | null)?.value?.trim();
      const password = (form.querySelector('input[name="password"]') as HTMLInputElement | null)?.value;
      const name = (form.querySelector('input[name="name"]') as HTMLInputElement | null)?.value?.trim();
      if (!id || !password) return;
      try {
        sessionStorage.setItem(CLAVE, JSON.stringify({ id, password, name: name || undefined }));
      } catch {
        /* sin almacenamiento: no pasa nada */
      }
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, []);
  return <input ref={ref} type="hidden" name="_recordar" value="1" readOnly />;
}

/** Va en el layout raíz: entrega la credencial pendiente cuando ya hay sesión. */
export function GuardarCredencial() {
  useEffect(() => {
    let pendiente: { id: string; password: string; name?: string } | null = null;
    try {
      const raw = sessionStorage.getItem(CLAVE);
      if (raw) pendiente = JSON.parse(raw);
    } catch {
      return;
    }
    if (!pendiente) return;
    // Sin sesión todavía (login fallido, o aún en la pantalla de registro con
    // error): se descarta para no guardar una contraseña equivocada.
    const haySesion = document.cookie.split(";").some((c) => /^\s*sb-[^=]*-auth-token/.test(c));
    if (!haySesion) {
      if (/[?&]error=/.test(location.search)) sessionStorage.removeItem(CLAVE);
      return;
    }
    sessionStorage.removeItem(CLAVE);
    const Cred = (window as unknown as { PasswordCredential?: new (data: { id: string; password: string; name?: string }) => Credential }).PasswordCredential;
    if (!Cred || !navigator.credentials?.store) return;
    try {
      void navigator.credentials.store(new Cred(pendiente)).catch(() => {});
    } catch {
      /* ignorar */
    }
  }, []);
  return null;
}
