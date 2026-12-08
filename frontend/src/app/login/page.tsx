"use client";

import Link from "next/link";
import { Suspense, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  crearEnlaceAuth,
  obtenerDestinoAuth,
} from "@/lib/destino-auth";
import styles from "./login.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className={styles.pagina}>
          <section className={styles.tarjeta}>
            <p role="status">Cargando inicio de sesión...</p>
          </section>
        </main>
      }
    >
      <FormularioLogin />
    </Suspense>
  );
}

function FormularioLogin() {
  const router = useRouter();
  const parametros = useSearchParams();

  const destino = obtenerDestinoAuth(parametros.get("next"));
  const vieneDeArticulo = destino !== "/panel";
  const enlaceRegistro = crearEnlaceAuth("/registro", destino);

  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const bloqueoEnvio = useRef(false);

  async function iniciarSesion(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (bloqueoEnvio.current) return;

    bloqueoEnvio.current = true;
    setError("");
    setCargando(true);

    try {
      const respuesta = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          correo: correo.trim().toLowerCase(),
          contrasena,
        }),
      });

      if (!respuesta.ok) {
        if (respuesta.status === 401) {
          setError("Correo o contraseña incorrectos.");
        } else if (respuesta.status === 400) {
          setError("Revisa el correo y la contraseña ingresados.");
        } else {
          setError("No pudimos iniciar sesión. Intenta nuevamente.");
        }

        return;
      }

      setContrasena("");

      const sesion = await fetch(`${API_URL}/auth/me`, {
        credentials: "include",
        cache: "no-store",
      });

      if (!sesion.ok) {
        setError(
          "No pudimos confirmar tu sesión. Intenta iniciar sesión nuevamente.",
        );
        return;
      }

      router.replace(destino);
    } catch {
      setError(
        "No pudimos conectar con el servidor. Revisa tu conexión e intenta nuevamente.",
      );
    } finally {
      bloqueoEnvio.current = false;
      setCargando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <section
        className={styles.tarjeta}
        aria-labelledby="titulo-login"
      >
        <Link
          href={vieneDeArticulo ? destino : "/"}
          className={styles.volver}
        >
          {vieneDeArticulo
            ? "← Volver al artículo"
            : "← Volver al inicio"}
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 id="titulo-login" className={styles.titulo}>
          Bienvenido de nuevo
        </h1>

        <p className={styles.descripcion}>
          {vieneDeArticulo
            ? "Inicia sesión para regresar al artículo y compartir tu opinión."
            : "Inicia sesión para acceder a tu cuenta."}
        </p>

        <form
          onSubmit={iniciarSesion}
          className={styles.formulario}
          aria-busy={cargando}
        >
          <div className={styles.campo}>
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="username"
              placeholder="tu@correo.com"
              value={correo}
              onChange={(event) => setCorreo(event.target.value)}
              maxLength={254}
              required
              disabled={cargando}
            />
          </div>

          <div className={styles.campo}>
            <label htmlFor="contrasena">Contraseña</label>
            <input
              id="contrasena"
              name="contrasena"
              type="password"
              autoComplete="current-password"
              value={contrasena}
              onChange={(event) =>
                setContrasena(event.target.value)
              }
              minLength={12}
              maxLength={128}
              required
              disabled={cargando}
            />
          </div>

          <Link
            href="/recuperar-contrasena"
            className={styles.volver}
          >
            ¿Olvidaste tu contraseña?
          </Link>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={styles.boton}
            disabled={cargando}
          >
            {cargando ? "Iniciando sesión..." : "Iniciar sesión"}
          </button>
        </form>

        <div className={styles.registro}>
          <strong>¿No tienes una cuenta?</strong>
          <p>
            <Link href={enlaceRegistro}>Regístrate ahora</Link>{" "}
            y sé parte de Tradiciones Unidas por México.
          </p>
        </div>

        <p className={styles.pie}>
          Nuestra cultura, nuestra comunidad.
        </p>
      </section>
    </main>
  );
}