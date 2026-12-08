"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./GestionCuenta.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type DatosCuenta = {
  nombre: string;
  telefono: string | null;
};

type Props = {
  usuario: DatosCuenta;
  disabled?: boolean;
  onActualizar: (datos: DatosCuenta) => void;
  onOcupado: (valor: boolean) => void;
};

type Respuesta = {
  message?: string | string[];
  mensaje?: string;
  usuario?: DatosCuenta;
};

type Accion = "guardar" | "contrasena" | "eliminar";

function detalle(datos: Respuesta, alternativa: string) {
  return Array.isArray(datos.message)
    ? datos.message.join(" ")
    : datos.message ?? alternativa;
}

export default function GestionCuenta({
  usuario,
  disabled = false,
  onActualizar,
  onOcupado,
}: Props) {
  const router = useRouter();

  const [nombre, setNombre] = useState(usuario.nombre);
  const [telefono, setTelefono] = useState(
    usuario.telefono?.replace(/^\+52/, "") ?? "",
  );

  const [contrasenaActual, setContrasenaActual] = useState("");
  const [contrasenaNueva, setContrasenaNueva] = useState("");
  const [confirmacionNueva, setConfirmacionNueva] = useState("");
  const [contrasenaCambiada, setContrasenaCambiada] = useState(false);

  const [contrasenaEliminar, setContrasenaEliminar] = useState("");
  const [confirmar, setConfirmar] = useState(false);

  const [accion, setAccion] = useState<Accion | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [errorContrasena, setErrorContrasena] = useState("");
  const [errorEliminar, setErrorEliminar] = useState("");
  const [sinSesion, setSinSesion] = useState(false);

  const dialogo = useRef<HTMLDialogElement>(null);
  const botonCancelar = useRef<HTMLButtonElement>(null);
  const botonAbrir = useRef<HTMLButtonElement>(null);
  const bloqueo = useRef(false);

  useEffect(() => {
    setNombre(usuario.nombre);
    setTelefono(usuario.telefono?.replace(/^\+52/, "") ?? "");
  }, [usuario.nombre, usuario.telefono]);

  const ocupado = accion !== null;
  const bloqueado =
    disabled || ocupado || sinSesion || contrasenaCambiada;

  function iniciarAccion(valor: Accion) {
    bloqueo.current = true;
    setAccion(valor);
    onOcupado(true);
  }

  function terminarAccion() {
    bloqueo.current = false;
    setAccion(null);
    onOcupado(false);
  }

  function limpiarContrasenas() {
    setContrasenaActual("");
    setContrasenaNueva("");
    setConfirmacionNueva("");
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (bloqueo.current || disabled || sinSesion) return;

    setError("");
    setMensaje("");

    if (!/^[0-9]{10}$/.test(telefono)) {
      setError("Escribe el teléfono con 10 dígitos, sin espacios.");
      return;
    }

    iniciarAccion("guardar");

    try {
      const respuesta = await fetch(`${API_URL}/auth/datos`, {
        method: "PUT",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: nombre.trim(),
          telefono,
        }),
      });

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (respuesta.status === 401) {
        setSinSesion(true);
        setError("Tu sesión expiró. Inicia sesión nuevamente.");
        return;
      }

      if (!respuesta.ok) {
        setError(detalle(datos, "No pudimos actualizar tus datos."));
        return;
      }

      if (!datos.usuario) {
        throw new Error("Respuesta incompleta.");
      }

      onActualizar(datos.usuario);
      setMensaje(datos.mensaje ?? "Tus datos fueron actualizados.");
      window.dispatchEvent(new Event("cuenta-actualizada"));
    } catch {
      setError(
        "No pudimos confirmar los cambios. Comprueba tu conexión y revisa los datos antes de volver a guardar.",
      );
    } finally {
      terminarAccion();
    }
  }

  async function cambiarContrasena(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (bloqueo.current || disabled || sinSesion) return;

    setErrorContrasena("");

    if (contrasenaNueva !== confirmacionNueva) {
      setErrorContrasena("Las nuevas contraseñas no coinciden.");
      return;
    }

    if (contrasenaActual === contrasenaNueva) {
      setErrorContrasena(
        "La nueva contraseña debe ser diferente de la actual.",
      );
      return;
    }

    iniciarAccion("contrasena");
    let completado = false;

    try {
      const respuesta = await fetch(`${API_URL}/auth/contrasena`, {
        method: "PUT",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contrasenaActual,
          contrasenaNueva,
        }),
      });

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (respuesta.status === 401) {
        setSinSesion(true);
        limpiarContrasenas();
        setErrorContrasena(
          "Tu sesión ya no está disponible. Inicia sesión nuevamente. Si hiciste un intento anterior, prueba con la nueva contraseña.",
        );
        return;
      }

      if (!respuesta.ok) {
        setErrorContrasena(
          detalle(datos, "No pudimos cambiar la contraseña."),
        );
        return;
      }

      completado = true;
      limpiarContrasenas();
      setSinSesion(true);
      setContrasenaCambiada(true);
      window.dispatchEvent(new Event("cuenta-actualizada"));
    } catch {
      limpiarContrasenas();
      setSinSesion(true);
      setErrorContrasena(
        "No pudimos confirmar el resultado. El cambio pudo completarse. Intenta iniciar sesión con la nueva contraseña; si no funciona, utiliza la recuperación por correo.",
      );
    } finally {
      setContrasenaActual("");

      if (completado) {
        // Conservamos bloqueadas las otras operaciones del perfil
        // hasta que la persona vuelva a iniciar sesión.
        setAccion(null);
      } else {
        terminarAccion();
      }
    }
  }

  function abrirConfirmacion() {
    if (bloqueo.current || disabled || sinSesion) return;

    setContrasenaEliminar("");
    setConfirmar(false);
    setErrorEliminar("");
    dialogo.current?.showModal();
    botonCancelar.current?.focus();
  }

  function cerrarConfirmacion() {
    if (bloqueo.current) return;

    dialogo.current?.close();
  }

  async function eliminar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      bloqueo.current ||
      disabled ||
      sinSesion ||
      !confirmar
    ) {
      return;
    }

    setErrorEliminar("");
    iniciarAccion("eliminar");

    try {
      const respuesta = await fetch(`${API_URL}/auth/cuenta`, {
        method: "DELETE",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contrasena: contrasenaEliminar,
          confirmar: true,
        }),
      });

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (respuesta.status === 401) {
        setSinSesion(true);
        setErrorEliminar(
          "La sesión ya no está disponible. Si hubo un intento anterior, comprueba si la cuenta ya fue eliminada.",
        );
        return;
      }

      if (!respuesta.ok) {
        setErrorEliminar(
          detalle(datos, "No pudimos eliminar la cuenta."),
        );
        return;
      }

      setContrasenaEliminar("");
      dialogo.current?.close();
      window.dispatchEvent(new Event("cuenta-actualizada"));
      router.replace("/");
      router.refresh();
    } catch {
      setErrorEliminar(
        "No pudimos confirmar el resultado. La eliminación pudo completarse: comprueba si todavía puedes iniciar sesión antes de intentarlo nuevamente.",
      );
    } finally {
      setContrasenaEliminar("");
      terminarAccion();
    }
  }

  if (contrasenaCambiada) {
    return (
      <section
        className={styles.seccion}
        aria-labelledby="contrasena-actualizada"
      >
        <div className={styles.tarjeta}>
          <h3 id="contrasena-actualizada">
            Contraseña actualizada
          </h3>

          <p className={styles.exito} role="status">
            Tu contraseña cambió correctamente. Las sesiones
            anteriores fueron invalidadas.
          </p>

          <p className={styles.descripcion}>
            Inicia sesión nuevamente con tu nueva contraseña.
          </p>

          <Link
            href="/login"
            className={styles.boton}
            style={{ textDecoration: "none" }}
          >
            Iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.seccion} aria-labelledby="gestion-cuenta">
      <div className={styles.cabecera}>
        <p>CONFIGURACIÓN</p>
        <h2 id="gestion-cuenta">Datos y seguridad de tu cuenta</h2>
      </div>

      {sinSesion && (
        <p className={styles.error} role="alert">
          Para continuar,{" "}
          <Link href="/login" className={styles.enlace}>
            inicia sesión nuevamente
          </Link>
          .
        </p>
      )}

      <div className={styles.columnas}>
        <section className={styles.tarjeta}>
          <h3>Editar mis datos</h3>

          <p className={styles.descripcion}>
            Tu nombre aparece en el encabezado y en tus comentarios.
            El teléfono no es público.
          </p>

          <form onSubmit={guardar} aria-busy={accion === "guardar"}>
            <div className={styles.campo}>
              <label htmlFor="editar-nombre">Nombre</label>
              <input
                id="editar-nombre"
                name="nombre"
                autoComplete="name"
                value={nombre}
                onChange={(event) => {
                  setNombre(event.target.value);
                  setMensaje("");
                }}
                minLength={2}
                maxLength={120}
                required
                disabled={bloqueado}
              />
            </div>

            <div className={styles.campo}>
              <label htmlFor="editar-telefono">
                Teléfono de México
              </label>
              <input
                id="editar-telefono"
                name="telefono"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={telefono}
                onChange={(event) => {
                  setTelefono(event.target.value);
                  setMensaje("");
                }}
                pattern="[0-9]{10}"
                minLength={10}
                maxLength={10}
                required
                disabled={bloqueado}
                aria-describedby="ayuda-editar-telefono"
              />
              <small id="ayuda-editar-telefono">
                Diez dígitos, sin espacios. Agregamos el prefijo +52.
              </small>
            </div>

            {mensaje && (
              <p className={styles.exito} role="status">
                {mensaje}
              </p>
            )}

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={styles.boton}
              disabled={bloqueado}
            >
              {accion === "guardar"
                ? "Guardando..."
                : "Guardar mis datos"}
            </button>
          </form>
        </section>

        <section className={styles.tarjeta}>
          <h3>Cambiar contraseña</h3>

          <p className={styles.descripcion}>
            Al guardar, tendrás que iniciar sesión nuevamente
            en tus dispositivos. Guarda primero cualquier otro
            cambio pendiente del perfil.
          </p>

          <form
            onSubmit={cambiarContrasena}
            aria-busy={accion === "contrasena"}
          >
            <div className={styles.campo}>
              <label htmlFor="cambio-contrasena-actual">
                Contraseña actual
              </label>
              <input
                id="cambio-contrasena-actual"
                name="contrasenaActual"
                type="password"
                autoComplete="current-password"
                value={contrasenaActual}
                onChange={(event) =>
                  setContrasenaActual(event.target.value)
                }
                minLength={1}
                maxLength={128}
                required
                disabled={bloqueado}
              />
            </div>

            <div className={styles.campo}>
              <label htmlFor="cambio-contrasena-nueva">
                Nueva contraseña
              </label>
              <input
                id="cambio-contrasena-nueva"
                name="contrasenaNueva"
                type="password"
                autoComplete="new-password"
                value={contrasenaNueva}
                onChange={(event) =>
                  setContrasenaNueva(event.target.value)
                }
                minLength={12}
                maxLength={128}
                required
                disabled={bloqueado}
                aria-describedby="ayuda-nueva-contrasena"
              />
              <small id="ayuda-nueva-contrasena">
                Entre 12 y 128 caracteres. Debe ser diferente
                de la contraseña actual.
              </small>
            </div>

            <div className={styles.campo}>
              <label htmlFor="confirmar-contrasena-nueva">
                Confirmar nueva contraseña
              </label>
              <input
                id="confirmar-contrasena-nueva"
                name="confirmacionNueva"
                type="password"
                autoComplete="new-password"
                value={confirmacionNueva}
                onChange={(event) =>
                  setConfirmacionNueva(event.target.value)
                }
                minLength={12}
                maxLength={128}
                required
                disabled={bloqueado}
              />
            </div>

            {errorContrasena && (
              <p className={styles.error} role="alert">
                {errorContrasena}
              </p>
            )}

            <button
              type="submit"
              className={styles.boton}
              disabled={bloqueado}
            >
              {accion === "contrasena"
                ? "Actualizando contraseña..."
                : "Cambiar contraseña"}
            </button>

            <p className={styles.descripcion} style={{ marginTop: 16 }}>
              ¿No recuerdas la actual?{" "}
              <Link
                href="/recuperar-contrasena"
                className={styles.enlace}
              >
                Recuperar por correo
              </Link>
            </p>
          </form>
        </section>

        <section
          className={`${styles.tarjeta} ${styles.peligro}`}
          style={{ gridColumn: "1 / -1" }}
        >
          <h3>Eliminar mi cuenta</h3>

          <p className={styles.descripcion}>
            Se eliminarán tu cuenta, tus comentarios y los registros
            asociados de privacidad, verificación y recuperación
            de la base de datos activa.
          </p>

          <p className={styles.descripcion}>
            No podrás recuperar esta cuenta. Los reportes ya
            descargados y las posibles copias de seguridad no se
            borran con esta operación.
          </p>

          <p className={styles.descripcion}>
            Si tienes artículos a tu nombre o eres el último
            administrador activo, el sistema impedirá la eliminación.
          </p>

          <button
            ref={botonAbrir}
            type="button"
            className={styles.botonPeligro}
            onClick={abrirConfirmacion}
            disabled={bloqueado}
          >
            Eliminar mi cuenta
          </button>
        </section>
      </div>

      <dialog
        ref={dialogo}
        className={styles.dialogo}
        aria-labelledby="titulo-eliminar"
        aria-describedby="descripcion-eliminar"
        onCancel={(event) => {
          if (bloqueo.current) event.preventDefault();
        }}
        onClose={() => {
          setContrasenaEliminar("");
          setConfirmar(false);
          botonAbrir.current?.focus();
        }}
      >
        <form onSubmit={eliminar} aria-busy={accion === "eliminar"}>
          <p className={styles.etiquetaPeligro}>
            ELIMINACIÓN DE CUENTA
          </p>

          <h2 id="titulo-eliminar">
            ¿Estás seguro de que deseas eliminar tu cuenta?
          </h2>

          <p id="descripcion-eliminar" className={styles.descripcion}>
            Perderás el acceso a esta cuenta y se eliminarán tus
            comentarios. Esta acción no se puede deshacer desde
            la plataforma.
          </p>

          <div className={styles.campo}>
            <label htmlFor="contrasena-eliminar">
              Contraseña actual
            </label>
            <input
              id="contrasena-eliminar"
              name="contrasena"
              type="password"
              autoComplete="current-password"
              value={contrasenaEliminar}
              onChange={(event) =>
                setContrasenaEliminar(event.target.value)
              }
              minLength={12}
              maxLength={128}
              required
              disabled={ocupado || sinSesion}
            />
          </div>

          <label className={styles.confirmacion}>
            <input
              type="checkbox"
              checked={confirmar}
              onChange={(event) =>
                setConfirmar(event.target.checked)
              }
              required
              disabled={ocupado || sinSesion}
            />
            <span>
              Entiendo las consecuencias y quiero eliminar mi cuenta.
            </span>
          </label>

          {errorEliminar && (
            <p className={styles.error} role="alert">
              {errorEliminar}
            </p>
          )}

          {sinSesion && (
            <p>
              <Link href="/login" className={styles.enlace}>
                Ir al inicio de sesión
              </Link>
            </p>
          )}

          <div className={styles.acciones}>
            <button
              ref={botonCancelar}
              type="button"
              className={styles.botonSecundario}
              onClick={cerrarConfirmacion}
              disabled={ocupado}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className={styles.botonPeligro}
              disabled={ocupado || sinSesion || !confirmar}
            >
              {accion === "eliminar"
                ? "Eliminando..."
                : "Eliminar definitivamente"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}