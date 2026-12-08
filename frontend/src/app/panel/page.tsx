"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import CamposPerfil, {
  PERFIL_VACIO,
  VERSION_AVISO,
  prepararPerfil,
} from "@/components/CamposPerfil";
import type { DatosPerfil } from "@/components/CamposPerfil";
import styles from "./panel.module.css";
import GestionCuenta from "@/components/GestionCuenta";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Usuario = {
  id: string;
  nombre: string;
  correoNormalizado: string;
  telefono: string | null;
  correoVerificado: boolean;
  rol: string;
  rangoEdad: string | null;
  sexo: string | null;
  tradicionFavorita: string | null;
  mayoriaEdadDeclarada: boolean;
  aceptaEstadisticas: boolean;
  versionAvisoEstadisticas: string | null;
};

type Respuesta = {
  message?: string | string[];
  mensaje?: string;
  usuario?: Usuario;
  correoVerificado?: boolean;
  reintentarEnSegundos?: number;
};

const accesosAdmin = [
  {
    href: "/admin/articulos/nuevo",
    titulo: "Crear artículo",
    descripcion: "Prepara una nueva publicación.",
    numero: "01",
  },
  {
    href: "/admin/articulos",
    titulo: "Administrar artículos",
    descripcion: "Edita, publica y archiva contenido.",
    numero: "02",
  },
  {
    href: "/admin/comentarios",
    titulo: "Moderar comentarios",
    descripcion: "Revisa las conversaciones.",
    numero: "03",
  },
  {
    href: "/admin/estadisticas",
    titulo: "Ver estadísticas",
    descripcion: "Consulta los datos de la comunidad.",
    numero: "04",
  },
];

function mensajeError(datos: Respuesta, alternativa: string) {
  return Array.isArray(datos.message)
    ? datos.message.join(" ")
    : datos.message ?? alternativa;
}

function perfilDeUsuario(usuario: Usuario): DatosPerfil {
  return {
    rangoEdad: usuario.rangoEdad ?? "",
    sexo: usuario.sexo ?? "",
    tradicionFavorita: usuario.tradicionFavorita ?? "",
    declaraMayorEdad: usuario.mayoriaEdadDeclarada === true,
    aceptaAvisoPrivacidad: false,
    aceptaEstadisticas:
      usuario.aceptaEstadisticas === true &&
      usuario.versionAvisoEstadisticas === VERSION_AVISO,
  };
}

export default function PanelPage() {
  const router = useRouter();
const [gestionOcupada, setGestionOcupada] = useState(false);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [perfil, setPerfil] = useState<DatosPerfil>({
    ...PERFIL_VACIO,
  });

  const [cargando, setCargando] = useState(true);
  const [accion, setAccion] = useState<
    "correo" | "comprobar" | "perfil" | "salir" | null
  >(null);

  const [error, setError] = useState("");
  const [errorCorreo, setErrorCorreo] = useState("");
  const [mensajeCorreo, setMensajeCorreo] = useState("");
  const [errorPerfil, setErrorPerfil] = useState("");
  const [mensajePerfil, setMensajePerfil] = useState("");
  const [sesionExpirada, setSesionExpirada] = useState(false);

  const [esperaHasta, setEsperaHasta] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const [hayCambios, setHayCambios] = useState(false);

  const operacionEnCurso = useRef(false);
 const ocupado = accion !== null || gestionOcupada;

  useEffect(() => {
    const controller = new AbortController();

    async function consultarSesion() {
      try {
        const respuesta = await fetch(`${API_URL}/auth/me`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (respuesta.status === 401) {
          router.replace("/login");
          return;
        }

        if (!respuesta.ok) {
          throw new Error("No se pudo consultar la sesión.");
        }

        const datos: { usuario: Usuario } = await respuesta.json();

        if (!controller.signal.aborted) {
          setUsuario(datos.usuario);
          setPerfil(perfilDeUsuario(datos.usuario));
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "No pudimos cargar tu cuenta. Comprueba la conexión e intenta nuevamente.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void consultarSesion();

    return () => controller.abort();
  }, [router]);

  useEffect(() => {
    if (!esperaHasta) return;

    function actualizar() {
      const restante = Math.max(
        0,
        Math.ceil((esperaHasta - Date.now()) / 1000),
      );

      setSegundos(restante);

      if (restante === 0) setEsperaHasta(0);
    }

    actualizar();
    const intervalo = window.setInterval(actualizar, 1000);

    return () => window.clearInterval(intervalo);
  }, [esperaHasta]);

  function iniciarEspera(valor?: number) {
    const espera =
      typeof valor === "number" && Number.isFinite(valor)
        ? Math.min(3600, Math.max(1, Math.ceil(valor)))
        : 60;

    setSegundos(espera);
    setEsperaHasta(Date.now() + espera * 1000);
  }

  async function enviarVerificacion() {
    if (
      operacionEnCurso.current ||
      sesionExpirada ||
      usuario?.correoVerificado ||
      Date.now() < esperaHasta
    ) {
      return;
    }

    operacionEnCurso.current = true;
    setAccion("correo");
    setErrorCorreo("");
    setMensajeCorreo("");

    try {
      const respuesta = await fetch(
        `${API_URL}/auth/correo/solicitar`,
        {
          method: "POST",
          credentials: "include",
          cache: "no-store",
        },
      );

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (respuesta.status === 401) {
        setSesionExpirada(true);
        setErrorCorreo("Tu sesión expiró. Inicia sesión nuevamente.");
        return;
      }

      if (respuesta.status === 429) {
        iniciarEspera(datos.reintentarEnSegundos);
      }

      if (!respuesta.ok) {
        setErrorCorreo(
          mensajeError(
            datos,
            "No pudimos enviar el enlace. Intenta nuevamente.",
          ),
        );
        return;
      }

      if (datos.correoVerificado === true) {
        setUsuario((actual) =>
          actual ? { ...actual, correoVerificado: true } : actual,
        );
      } else {
        iniciarEspera(datos.reintentarEnSegundos);
      }

      setMensajeCorreo(
        datos.mensaje ?? "Solicitud procesada. Revisa tu correo.",
      );
    } catch {
      setErrorCorreo(
        "No pudimos confirmar el envío. Revisa tu correo antes de solicitar otro enlace.",
      );
    } finally {
      operacionEnCurso.current = false;
      setAccion(null);
    }
  }

  async function comprobarVerificacion() {
    if (operacionEnCurso.current || sesionExpirada) return;

    operacionEnCurso.current = true;
    setAccion("comprobar");
    setErrorCorreo("");
    setMensajeCorreo("");

    try {
      const respuesta = await fetch(`${API_URL}/auth/me`, {
        credentials: "include",
        cache: "no-store",
      });

      if (respuesta.status === 401) {
        setSesionExpirada(true);
        setErrorCorreo("Tu sesión expiró. Inicia sesión nuevamente.");
        return;
      }

      if (!respuesta.ok) {
        throw new Error("No se pudo comprobar el correo.");
      }

      const datos: { usuario: Usuario } = await respuesta.json();

      // Actualizamos solo la verificación para conservar
      // los cambios pendientes del formulario.
      setUsuario((actual) =>
        actual
          ? {
              ...actual,
              correoVerificado: datos.usuario.correoVerificado,
            }
          : actual,
      );

      setMensajeCorreo(
        datos.usuario.correoVerificado
          ? "Tu correo ya está verificado."
          : "Tu correo sigue pendiente. Abre el enlace recibido y confirma la verificación.",
      );
    } catch {
      setErrorCorreo(
        "No pudimos comprobar el estado. Intenta nuevamente.",
      );
    } finally {
      operacionEnCurso.current = false;
      setAccion(null);
    }
  }

  async function guardarPerfil(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (operacionEnCurso.current || sesionExpirada) return;

    setErrorPerfil("");
    setMensajePerfil("");

    if (!perfil.declaraMayorEdad) {
      setErrorPerfil("Debes declarar que tienes 18 años o más.");
      return;
    }

    if (!perfil.aceptaAvisoPrivacidad) {
      setErrorPerfil("Debes revisar y aceptar el aviso de privacidad.");
      return;
    }

    operacionEnCurso.current = true;
    setAccion("perfil");

    try {
      const respuesta = await fetch(`${API_URL}/auth/perfil`, {
        method: "PUT",
        credentials: "include",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prepararPerfil(perfil)),
      });

      const datos: Respuesta =
        await respuesta.json().catch(() => ({}));

      if (respuesta.status === 401) {
        setSesionExpirada(true);
        setErrorPerfil(
          "Tu sesión expiró. Inicia sesión nuevamente para guardar.",
        );
        return;
      }

      if (!respuesta.ok) {
        setErrorPerfil(
          mensajeError(
            datos,
            "No pudimos guardar tu perfil. Intenta nuevamente.",
          ),
        );
        return;
      }

      if (!datos.usuario) {
        throw new Error("Respuesta incompleta.");
      }

      setUsuario(datos.usuario);
      setPerfil(perfilDeUsuario(datos.usuario));
      setHayCambios(false);
      setMensajePerfil(
        datos.mensaje ?? "Tu perfil fue actualizado correctamente.",
      );
    } catch {
      setErrorPerfil(
        "No pudimos confirmar los cambios. Revisa tu conexión; al recargar puedes comprobar si se guardaron.",
      );
    } finally {
      operacionEnCurso.current = false;
      setAccion(null);
    }
  }

  async function cerrarSesion() {
    if (operacionEnCurso.current) return;

    operacionEnCurso.current = true;
    setAccion("salir");
    setError("");

    try {
      const respuesta = await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (!respuesta.ok) {
        throw new Error("No se pudo cerrar la sesión.");
      }

      setUsuario(null);
      router.replace("/login");
    } catch {
      setError("No pudimos cerrar la sesión. Intenta nuevamente.");
    } finally {
      operacionEnCurso.current = false;
      setAccion(null);
    }
  }

  const esAdmin = usuario?.rol === "ADMIN";
  const primerNombre = usuario?.nombre.trim().split(/\s+/)[0] || "";
  const nombreEncabezado = esAdmin
    ? `ADMIN ${primerNombre}`
    : primerNombre;

  const iniciales =
    usuario?.nombre
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0])
      .join("")
      .toUpperCase() || "TU";

  return (
    <div className={styles.pagina}>
      <header className={styles.encabezado}>
        <Link
          href="/"
          className={styles.marca}
          aria-label="Tradiciones Unidas por México, inicio"
        >
          <Image
            src="/logo-tradiciones.webp"
            alt=""
            width={64}
            height={64}
            className={styles.logo}
          />
          <span>
            Tradiciones Unidas
            <small>POR MÉXICO</small>
          </span>
        </Link>

        <Link href="/" className={styles.botonSecundario}>
          Volver al inicio
        </Link>
      </header>

      <main className={styles.contenedor}>
        <div className={styles.presentacion}>
          <div>
            <p className={styles.etiqueta}>TU ESPACIO EN LA COMUNIDAD</p>
            <h1>Mi perfil</h1>
            <p className={styles.descripcion}>
              Administra tu cuenta, tus intereses y tus preferencias.
            </p>
          </div>

          {usuario && (
            <span className={styles.identificacion}>
              {nombreEncabezado}
            </span>
          )}
        </div>

        {cargando && (
          <p className={styles.tarjeta} role="status">
            Consultando tu sesión...
          </p>
        )}

        {error && (
          <div className={styles.error} role="alert">
            <p>{error}</p>
            {!usuario && !cargando && (
              <button
                type="button"
                className={styles.boton}
                onClick={() => window.location.reload()}
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {sesionExpirada && (
          <div className={styles.aviso} role="alert">
            <p>
              Tu sesión expiró. Inicia sesión nuevamente para continuar.
            </p>
            <Link href="/login" className={styles.botonSecundario}>
              Iniciar sesión
            </Link>
          </div>
        )}

        {usuario && (
          <>
            <div className={styles.distribucion}>
              <aside className={styles.columnaCuenta}>
                <section
                  className={styles.tarjeta}
                  aria-labelledby="titulo-cuenta"
                >
                  <div className={styles.resumenUsuario}>
                    <div className={styles.avatar} aria-hidden="true">
                      {iniciales}
                    </div>

                    <div className={styles.nombreUsuario}>
                      <span className={styles.insignia}>
                        {esAdmin ? "ADMINISTRADOR" : "COMUNIDAD"}
                      </span>
                      <h2 id="titulo-cuenta">{usuario.nombre}</h2>
                    </div>
                  </div>

                  <dl className={styles.datosCuenta}>
                    <div>
                      <dt>Correo electrónico</dt>
                      <dd>{usuario.correoNormalizado}</dd>
                    </div>
                    <div>
                      <dt>Teléfono</dt>
                      <dd>{usuario.telefono ?? "No registrado"}</dd>
                    </div>
                    <div>
                      <dt>Tipo de cuenta</dt>
                      <dd>
                        {esAdmin ? "Administrador" : "Usuario registrado"}
                      </dd>
                    </div>
                  </dl>

                  <div className={styles.sesion}>
                    <button
                      type="button"
                      onClick={cerrarSesion}
                      className={styles.botonSalir}
                      disabled={ocupado}
                    >
                      {accion === "salir"
                        ? "Cerrando sesión..."
                        : "Cerrar sesión"}
                    </button>
                    {hayCambios && (
                      <small>
                        Guarda tus cambios antes de cerrar sesión.
                      </small>
                    )}
                  </div>
                </section>

                <section
                  className={styles.tarjeta}
                  aria-labelledby="titulo-verificacion"
                >
                  <p className={styles.etiqueta}>ACCESO A COMENTARIOS</p>
                  <h2 id="titulo-verificacion">Verificación del correo</h2>

                  <span
                    className={
                      usuario.correoVerificado
                        ? styles.estadoVerificado
                        : styles.estadoPendiente
                    }
                  >
                    {usuario.correoVerificado
                      ? "Correo verificado"
                      : "Pendiente de verificación"}
                  </span>

                  <p className={styles.descripcion}>
                    {usuario.correoVerificado
                      ? "Tu correo está confirmado. Puedes participar en los comentarios con tu sesión iniciada."
                      : "Confirma tu correo para publicar comentarios. El enlace vence en 30 minutos."}
                  </p>

                  {!usuario.correoVerificado && (
                    <div className={styles.accionesCorreo}>
                      <button
                        type="button"
                        className={styles.boton}
                        onClick={enviarVerificacion}
                        disabled={
                          ocupado || segundos > 0 || sesionExpirada
                        }
                      >
                        {accion === "correo"
                          ? "Enviando..."
                          : segundos > 0
                            ? `Reenviar en ${segundos} s`
                            : "Enviar enlace"}
                      </button>

                      <button
                        type="button"
                        className={styles.botonSecundario}
                        onClick={comprobarVerificacion}
                        disabled={ocupado || sesionExpirada}
                      >
                        {accion === "comprobar"
                          ? "Comprobando..."
                          : "Ya verifiqué mi correo"}
                      </button>
                    </div>
                  )}

                  {mensajeCorreo && (
                    <p className={styles.exito} role="status">
                      {mensajeCorreo}
                    </p>
                  )}

                  {errorCorreo && (
                    <p className={styles.error} role="alert">
                      {errorCorreo}
                    </p>
                  )}
                </section>
              </aside>

              <section
                className={styles.tarjeta}
                aria-labelledby="titulo-intereses"
              >
                <p className={styles.etiqueta}>PERFIL Y PREFERENCIAS</p>
                <h2 id="titulo-intereses">Cuéntanos sobre ti</h2>
                <p className={styles.descripcion}>
                  Actualiza tus intereses o selecciona “Sin responder”
                  para borrar un dato opcional.
                </p>

                <div className={styles.resumenPrivacidad}>
                  <div>
                    <strong>Participación en estadísticas</strong>
                    <span>Autorización actualmente guardada</span>
                  </div>
                  <span className={styles.insignia}>
                    {usuario.aceptaEstadisticas
                      ? "Autorizada"
                      : "No autorizada"}
                  </span>
                </div>

                <form
                  onSubmit={guardarPerfil}
                  aria-busy={accion === "perfil"}
                >
                  <div className={styles.campos}>
                    <CamposPerfil
                      valor={perfil}
                      onChange={(valor) => {
                        setPerfil(valor);
                        setHayCambios(true);
                        setMensajePerfil("");
                        setErrorPerfil("");
                      }}
                      disabled={ocupado || sesionExpirada}
                    />
                  </div>

                  {errorPerfil && (
                    <p className={styles.error} role="alert">
                      {errorPerfil}
                    </p>
                  )}

                  {mensajePerfil && (
                    <p className={styles.exito} role="status">
                      {mensajePerfil}
                    </p>
                  )}

                  <div className={styles.pieFormulario}>
                    <p>
                      {hayCambios
                        ? "Tienes cambios pendientes de guardar."
                        : "Tus datos del perfil no se muestran en los comentarios."}
                    </p>

                    <button
                      type="submit"
                      className={styles.boton}
                      disabled={ocupado || sesionExpirada}
                    >
                      {accion === "perfil"
                        ? "Guardando..."
                        : "Guardar perfil"}
                    </button>
                  </div>
                </form>
              </section>
            </div>

<GestionCuenta
  usuario={usuario}
  disabled={accion !== null || sesionExpirada}
  onActualizar={(datos) => {
    setUsuario((actual) =>
      actual ? { ...actual, ...datos } : actual,
    );
  }}
  onOcupado={(valor) => {
    operacionEnCurso.current = valor;
    setGestionOcupada(valor);
  }}
/>

            {esAdmin && (
              <section
                className={styles.administracion}
                aria-labelledby="titulo-administracion"
              >
                <div className={styles.tituloAdministracion}>
                  <div>
                    <p className={styles.etiqueta}>GESTIÓN DE LA PLATAFORMA</p>
                    <h2 id="titulo-administracion">
                      Herramientas de administración
                    </h2>
                  </div>
                  <span className={styles.insignia}>ACCESO ADMIN</span>
                </div>

                <div className={styles.accesosAdmin}>
                  {accesosAdmin.map((acceso) => (
                    <Link
                      key={acceso.href}
                      href={acceso.href}
                      className={styles.accesoAdmin}
                    >
                      <span className={styles.numeroAcceso}>
                        {acceso.numero}
                        <span aria-hidden="true">↗</span>
                      </span>
                      <h3>{acceso.titulo}</h3>
                      <p>{acceso.descripcion}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <footer className={styles.pie}>
        Tradiciones Unidas por México · Nuestra cultura, nuestra comunidad.
      </footer>
    </div>
  );
}