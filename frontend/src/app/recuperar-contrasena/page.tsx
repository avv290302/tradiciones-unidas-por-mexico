"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "../login/login.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Respuesta = {
  message?: string | string[];
  reintentarEnSegundos?: number;
};

export default function RecuperarContrasenaPage() {
  const [correo, setCorreo] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [esperaHasta, setEsperaHasta] = useState(0);
  const [segundos, setSegundos] = useState(0);

  const bloqueoEnvio = useRef(false);

  useEffect(() => {
    if (!esperaHasta) return;

    function actualizar() {
      const restantes = Math.max(
        0,
        Math.ceil((esperaHasta - Date.now()) / 1000),
      );

      setSegundos(restantes);

      if (restantes === 0) {
        setEsperaHasta(0);
      }
    }

    actualizar();

    const intervalo = window.setInterval(actualizar, 1000);

    return () => window.clearInterval(intervalo);
  }, [esperaHasta]);

  function iniciarEspera(valor?: number) {
    const duracion =
      typeof valor === "number" && Number.isFinite(valor)
        ? Math.min(3600, Math.max(1, Math.ceil(valor)))
        : 60;

    setSegundos(duracion);
    setEsperaHasta(Date.now() + duracion * 1000);
  }

  async function solicitar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      bloqueoEnvio.current ||
      Date.now() < esperaHasta
    ) {
      return;
    }

    bloqueoEnvio.current = true;
    setCargando(true);
    setError("");
    setMensaje("");

    try {
      const respuesta = await fetch(
        `${API_URL}/auth/contrasena/solicitar`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          body: JSON.stringify({
            correo: correo.trim().toLowerCase(),
          }),
        },
      );

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        if (respuesta.status === 429) {
          iniciarEspera(datos.reintentarEnSegundos);
        }

        const detalle = Array.isArray(datos.message)
          ? datos.message.join(" ")
          : datos.message;

        setError(
          detalle ??
            "No pudimos procesar la solicitud. Intenta nuevamente.",
        );
        return;
      }

      setMensaje(
        "Si existe una cuenta activa con ese correo, recibirás un enlace para recuperar tu contraseña. Revisa también la carpeta de spam.",
      );

      iniciarEspera(datos.reintentarEnSegundos);
    } catch {
      setError(
        "No pudimos confirmar la solicitud. Revisa tu correo antes de intentarlo nuevamente.",
      );
      iniciarEspera(60);
    } finally {
      bloqueoEnvio.current = false;
      setCargando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <section
        className={styles.tarjeta}
        aria-labelledby="titulo-recuperacion"
      >
        <Link href="/login" className={styles.volver}>
          ← Volver a iniciar sesión
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 id="titulo-recuperacion" className={styles.titulo}>
          Recupera tu cuenta
        </h1>

        <p className={styles.descripcion}>
          Escribe el correo con el que te registraste para solicitar
          un enlace y elegir una nueva contraseña.
        </p>

        <form
          onSubmit={solicitar}
          className={styles.formulario}
          aria-busy={cargando}
        >
          <div className={styles.campo}>
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={correo}
              onChange={(event) => setCorreo(event.target.value)}
              maxLength={254}
              required
              disabled={cargando}
            />
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          {mensaje && (
            <p className={styles.exito} role="status">
              {mensaje}
            </p>
          )}

          <button
            type="submit"
            className={styles.boton}
            disabled={cargando || segundos > 0}
          >
            {cargando
              ? "Solicitando enlace..."
              : segundos > 0
                ? `Volver a solicitar en ${segundos}s`
                : "Enviar enlace de recuperación"}
          </button>
        </form>

        <p className={styles.descripcion}>
          El enlace vence en 30 minutos. Si solicitas varios,
          utiliza el más reciente.
        </p>

        <p className={styles.pie}>
          Desde Zacatecas, unidos por nuestras tradiciones.
        </p>
      </section>
    </main>
  );
}