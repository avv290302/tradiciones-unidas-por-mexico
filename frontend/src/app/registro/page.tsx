"use client";

import Link from "next/link";
import { Suspense, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  crearEnlaceAuth,
  obtenerDestinoAuth,
} from "@/lib/destino-auth";
import CamposPerfil, {
  PERFIL_VACIO,
  prepararPerfil,
} from "@/components/CamposPerfil";
import type { DatosPerfil } from "@/components/CamposPerfil";
import styles from "../login/login.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type RespuestaRegistro = {
  message?: string | string[];
  correoVerificacionEnviado?: boolean;
};

export default function RegistroPage() {
  return (
    <Suspense
      fallback={
        <main className={styles.pagina}>
          <section className={styles.tarjeta}>
            <p role="status">Cargando registro...</p>
          </section>
        </main>
      }
    >
      <FormularioRegistro />
    </Suspense>
  );
}

function FormularioRegistro() {
  const parametros = useSearchParams();

  const destino = obtenerDestinoAuth(parametros.get("next"));
  const vieneDeArticulo = destino !== "/panel";
  const enlaceLogin = crearEnlaceAuth("/login", destino);
  const enlaceMiCuenta = crearEnlaceAuth("/login", "/panel");

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [perfil, setPerfil] = useState<DatosPerfil>({
    ...PERFIL_VACIO,
  });

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [registrado, setRegistrado] = useState(false);
  const [correoEnviado, setCorreoEnviado] = useState(false);
  const [correoRegistrado, setCorreoRegistrado] = useState("");

  const bloqueoEnvio = useRef(false);

  async function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (bloqueoEnvio.current || registrado) return;

    setError("");

    if (!/^[0-9]{10}$/.test(telefono)) {
      setError("Escribe tu teléfono de México con 10 dígitos.");
      return;
    }

    if (contrasena !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (!perfil.declaraMayorEdad) {
      setError("Debes declarar que tienes 18 años o más.");
      return;
    }

    if (!perfil.aceptaAvisoPrivacidad) {
      setError("Debes revisar y aceptar el aviso del prototipo.");
      return;
    }

    bloqueoEnvio.current = true;
    setCargando(true);

    try {
      const respuesta = await fetch(`${API_URL}/auth/registro`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: nombre.trim(),
          correo: correo.trim().toLowerCase(),
          telefono,
          contrasena,
          ...prepararPerfil(perfil),
        }),
      });

      const datos: RespuestaRegistro =
        await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        const detalle = Array.isArray(datos.message)
          ? datos.message.join(" ")
          : datos.message;

        setError(
          detalle ?? "No pudimos crear la cuenta. Intenta nuevamente.",
        );
        return;
      }

      setCorreoRegistrado(correo.trim().toLowerCase());
      setCorreoEnviado(datos.correoVerificacionEnviado === true);
      setContrasena("");
      setConfirmacion("");
      setRegistrado(true);
    } catch {
      setError(
        "No pudimos confirmar el registro. Intenta iniciar sesión antes de volver a crear la cuenta.",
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
        aria-labelledby="titulo-registro"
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

        <h1 id="titulo-registro" className={styles.titulo}>
          Sé parte de nuestra comunidad
        </h1>

        <p className={styles.descripcion}>
          Registro para personas de 18 años o más.
        </p>

        {registrado ? (
          <div className={styles.formulario}>
            <p className={styles.exito} role="status">
              Tu cuenta fue creada correctamente.
            </p>

            {correoEnviado ? (
              <p className={styles.descripcion}>
                Enviamos un enlace de verificación a{" "}
                <strong style={{ overflowWrap: "anywhere" }}>
                  {correoRegistrado}
                </strong>
                . Revisa también la carpeta de spam. El enlace vence
                en 30 minutos. Necesitas verificar tu correo e iniciar
                sesión para publicar comentarios.
              </p>
            ) : (
              <p className={styles.advertencia}>
                Tu cuenta está creada, pero no pudimos confirmar el
                envío del correo. Inicia sesión y solicita un enlace
                desde Mi cuenta.
              </p>
            )}

            <Link
              href={correoEnviado ? enlaceLogin : enlaceMiCuenta}
              className={styles.enlaceBoton}
            >
              Iniciar sesión
            </Link>
          </div>
        ) : (
          <>
            <p className={styles.advertencia}>
              Prototipo en desarrollo: usa un nombre de prueba, un
              correo propio al que tengas acceso y una contraseña
              exclusiva. No introduzcas datos de otras personas.
            </p>

            <form
              onSubmit={registrar}
              className={styles.formulario}
              aria-busy={cargando}
            >
              <div className={styles.campo}>
                <label htmlFor="nombre">Nombre</label>
                <input
                  id="nombre"
                  name="nombre"
                  autoComplete="name"
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                  disabled={cargando}
                />
              </div>

              <div className={styles.campo}>
                <label htmlFor="correo">Correo electrónico</label>
                <input
                  id="correo"
                  name="correo"
                  type="email"
                  autoComplete="email"
                  value={correo}
                  onChange={(event) => setCorreo(event.target.value)}
                  maxLength={254}
                  required
                  disabled={cargando}
                />
              </div>

              <div className={styles.campo}>
                <label htmlFor="telefono">
                  Teléfono de México
                </label>
                <input
                  id="telefono"
                  name="telefono"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={telefono}
                  onChange={(event) =>
                    setTelefono(event.target.value)
                  }
                  minLength={10}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  aria-describedby="ayuda-telefono"
                  required
                  disabled={cargando}
                />
                <small id="ayuda-telefono">
                  Escribe 10 dígitos, sin espacios. Agregamos +52.
                  No se muestra públicamente ni se verifica por SMS.
                </small>
              </div>

              <div className={styles.campo}>
                <label htmlFor="contrasena">Contraseña</label>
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
                  aria-describedby="ayuda-contrasena"
                  required
                  disabled={cargando}
                />
                <small id="ayuda-contrasena">
                  Entre 12 y 128 caracteres.
                </small>
              </div>

              <div className={styles.campo}>
                <label htmlFor="confirmacion">
                  Confirmar contraseña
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
                  disabled={cargando}
                />
              </div>

              <CamposPerfil
                valor={perfil}
                onChange={setPerfil}
                disabled={cargando}
              />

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
                {cargando
                  ? "Creando cuenta y enviando correo..."
                  : "Crear cuenta"}
              </button>
            </form>

            <p className={styles.registro}>
              ¿Ya tienes una cuenta?{" "}
              <Link href={enlaceLogin}>Inicia sesión</Link>
            </p>
          </>
        )}
      </section>
    </main>
  );
}