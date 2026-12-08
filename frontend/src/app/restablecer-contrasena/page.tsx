"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "../login/login.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Respuesta = {
  message?: string | string[];
};

export default function RestablecerContrasenaPage() {
  const [token, setToken] = useState("");
  const [preparando, setPreparando] = useState(true);
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [completado, setCompletado] = useState(false);
  const [error, setError] = useState("");

  const bloqueoEnvio = useRef(false);

  useEffect(() => {
    const parametros = new URLSearchParams(
      window.location.hash.slice(1),
    );

    const valor = parametros.get("token");

    if (valor && /^[a-f0-9]{64}$/.test(valor)) {
      setToken(valor);
    } else {
      setError(
        "El enlace está incompleto o no es válido. Solicita uno nuevo.",
      );
    }

    setPreparando(false);
  }, []);

  async function restablecer(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (bloqueoEnvio.current || completado || !token) {
      return;
    }

    setError("");

    if (contrasena !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (contrasena.length < 12 || contrasena.length > 128) {
      setError(
        "La contraseña debe tener entre 12 y 128 caracteres.",
      );
      return;
    }

    bloqueoEnvio.current = true;
    setGuardando(true);

    try {
      const respuesta = await fetch(
        `${API_URL}/auth/contrasena/restablecer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            token,
            contrasena,
          }),
        },
      );

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        const detalle = Array.isArray(datos.message)
          ? datos.message.join(" ")
          : datos.message;

        setError(
          detalle ??
            "No pudimos cambiar la contraseña. Intenta nuevamente.",
        );
        return;
      }

      setContrasena("");
      setConfirmacion("");
      setToken("");
      setCompletado(true);

      // Quitamos el token de la dirección después del cambio.
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    } catch {
      setError(
        "No pudimos confirmar el resultado. Intenta iniciar sesión con la nueva contraseña; si no funciona, vuelve a intentarlo o solicita otro enlace.",
      );
    } finally {
      bloqueoEnvio.current = false;
      setGuardando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <section
        className={styles.tarjeta}
        aria-labelledby="titulo-restablecer"
      >
        <Link href="/login" className={styles.volver}>
          ← Volver a iniciar sesión
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 id="titulo-restablecer" className={styles.titulo}>
          {completado
            ? "Contraseña actualizada"
            : "Crea una nueva contraseña"}
        </h1>

        {preparando && (
          <p className={styles.descripcion} role="status">
            Preparando el formulario...
          </p>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {completado ? (
          <div className={styles.formulario}>
            <p className={styles.exito} role="status">
              Tu contraseña fue actualizada correctamente.
              Tus sesiones anteriores dejaron de ser válidas.
            </p>

            <Link href="/login" className={styles.enlaceBoton}>
              Iniciar sesión
            </Link>
          </div>
        ) : (
          !preparando && (
            <>
              {token && (
                <>
                  <p className={styles.descripcion}>
                    Elige una contraseña de entre 12 y 128 caracteres.
                    Al guardar, tendrás que iniciar sesión nuevamente.
                  </p>

                  <form
                    onSubmit={restablecer}
                    className={styles.formulario}
                    aria-busy={guardando}
                  >
                    <div className={styles.campo}>
                      <label htmlFor="contrasena">
                        Nueva contraseña
                      </label>
                      <input
                        id="contrasena"
                        name="contrasena"
                        type="password"
                        autoComplete="new-password"
                        value={contrasena}
                        onChange={(event) =>
                          setContrasena(event.target.value)
                        }
                        minLength={12}
                        maxLength={128}
                        required
                        disabled={guardando}
                      />
                    </div>

                    <div className={styles.campo}>
                      <label htmlFor="confirmacion">
                        Confirmar nueva contraseña
                      </label>
                      <input
                        id="confirmacion"
                        name="confirmacion"
                        type="password"
                        autoComplete="new-password"
                        value={confirmacion}
                        onChange={(event) =>
                          setConfirmacion(event.target.value)
                        }
                        minLength={12}
                        maxLength={128}
                        required
                        disabled={guardando}
                      />
                    </div>

                    <button
                      type="submit"
                      className={styles.boton}
                      disabled={guardando}
                    >
                      {guardando
                        ? "Guardando contraseña..."
                        : "Guardar nueva contraseña"}
                    </button>
                  </form>
                </>
              )}

              <p className={styles.registro}>
                ¿Tu enlace ya no funciona?{" "}
                <Link href="/recuperar-contrasena">
                  Solicita uno nuevo
                </Link>
              </p>
            </>
          )
        )}

        <p className={styles.pie}>
          Nuestra cultura, nuestra comunidad.
        </p>
      </section>
    </main>
  );
}