"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "../login/login.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type RespuestaConfirmacion = {
  mensaje?: string;
  message?: string | string[];
};

export default function VerificarCorreoPage() {
  const [token, setToken] = useState("");
  const [preparando, setPreparando] = useState(true);
  const [confirmando, setConfirmando] = useState(false);
  const [verificado, setVerificado] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const confirmacionEnCurso = useRef(false);

  useEffect(() => {
    // El backend coloca el token después de # en el enlace.
    // Lo leemos en el navegador, sin enviarlo en la URL al servidor.
    const parametros = new URLSearchParams(
      window.location.hash.slice(1),
    );

    const valor = parametros.get("token") ?? "";

    if (/^[a-f0-9]{64}$/.test(valor)) {
      setToken(valor);
    } else {
      setError(
        "El enlace está incompleto o no es válido. Solicita uno nuevo desde Mi cuenta.",
      );
    }

    setPreparando(false);
  }, []);

  async function confirmarCorreo() {
    if (
      !token ||
      confirmacionEnCurso.current ||
      verificado
    ) {
      return;
    }

    confirmacionEnCurso.current = true;
    setConfirmando(true);
    setError("");

    try {
      const respuesta = await fetch(
        `${API_URL}/auth/correo/confirmar`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({ token }),
        },
      );

      const datos: RespuestaConfirmacion = await respuesta
        .json()
        .catch(() => ({}));

      if (!respuesta.ok) {
        const detalle = Array.isArray(datos.message)
          ? datos.message.join(" ")
          : datos.message;

        setError(
          detalle ??
            "No pudimos verificar tu correo. Intenta nuevamente.",
        );

        if (respuesta.status === 400) {
          setToken("");
        }

        return;
      }

      setVerificado(true);
      setToken("");
      setMensaje(
        datos.mensaje ??
          "Tu correo electrónico fue verificado correctamente.",
      );

      // Eliminamos el token de la barra de direcciones.
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
    } catch {
      setError(
        "No pudimos conectar con el servidor. Comprueba tu conexión e intenta nuevamente.",
      );
    } finally {
      confirmacionEnCurso.current = false;
      setConfirmando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <section
        className={styles.tarjeta}
        aria-labelledby="titulo-verificacion"
      >
        <Link href="/" className={styles.volver}>
          ← Volver al inicio
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 id="titulo-verificacion" className={styles.titulo}>
          {verificado ? "Correo verificado" : "Verifica tu correo"}
        </h1>

        <div className={styles.formulario}>
          {preparando && (
            <p className={styles.descripcion} role="status">
              Preparando la verificación...
            </p>
          )}

          {!preparando && !verificado && token && (
            <>
              <p className={styles.descripcion}>
                Pulsa el botón para confirmar tu dirección de correo
                y poder participar en los comentarios de nuestra
                comunidad.
              </p>

              <button
                type="button"
                className={styles.boton}
                onClick={confirmarCorreo}
                disabled={confirmando}
              >
                {confirmando
                  ? "Verificando correo..."
                  : "Confirmar mi correo"}
              </button>
            </>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          {verificado && (
            <>
              <p className={styles.exito} role="status">
                {mensaje}
              </p>

              <p className={styles.descripcion}>
                Para comentar, regresa a las publicaciones con tu
                sesión iniciada.
              </p>

              <Link href="/" className={styles.enlaceBoton}>
                Ver publicaciones
              </Link>
            </>
          )}

          {!preparando && (
            <Link href="/panel" className={styles.enlaceBoton}>
              {verificado
                ? "Ir a Mi cuenta"
                : "Ir a Mi cuenta para solicitar otro enlace"}
            </Link>
          )}
        </div>

        <p className={styles.pie}>
          Desde Zacatecas, unidos por las tradiciones de México.
        </p>
      </section>
    </main>
  );
}


