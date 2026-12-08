"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./comentarios.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type EstadoComentario = "VISIBLE" | "OCULTO";
type Filtro = "TODOS" | EstadoComentario;

type Comentario = {
  id: string;
  contenido: string;
  estado: EstadoComentario;
  creadoEn: string;
  usuario: {
    nombre: string;
  };
  articulo: {
    id: string;
    titulo: string;
    slug: string;
    estado: "BORRADOR" | "PUBLICADO" | "ARCHIVADO";
  };
};

type Resultado = {
  comentarios: Comentario[];
  pagina: number;
  total: number;
  totalPaginas: number;
};

export default function ComentariosAdminPage() {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [pagina, setPagina] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [acceso, setAcceso] = useState<
    "pendiente" | "permitido" | "sin-sesion" | "prohibido"
  >("pendiente");

  const bloqueo = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");
      setResultado(null);

      const parametros = new URLSearchParams({
        pagina: String(pagina),
      });

      if (filtro !== "TODOS") {
        parametros.set("estado", filtro);
      }

      try {
        const respuesta = await fetch(
          `${API_URL}/admin/comentarios?${parametros.toString()}`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        if (respuesta.status === 401) {
          setAcceso("sin-sesion");
          setMensaje("");
          return;
        }

        if (respuesta.status === 403) {
          setAcceso("prohibido");
          setMensaje("");
          return;
        }

        if (!respuesta.ok) {
          throw new Error("No se pudieron consultar los comentarios.");
        }

        const datos: Resultado = await respuesta.json();

        if (controller.signal.aborted) return;

        // Si la última página quedó vacía, regresamos a una válida.
        const ultimaPagina = Math.max(1, datos.totalPaginas);

        if (pagina > ultimaPagina) {
          setPagina(ultimaPagina);
          return;
        }

        setResultado(datos);
        setAcceso("permitido");
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "No pudimos cargar los comentarios. Intenta nuevamente.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargar();

    return () => controller.abort();
  }, [pagina, filtro, recarga]);

  async function cambiarEstado(comentario: Comentario) {
    if (bloqueo.current || cargando) return;

    const nuevoEstado: EstadoComentario =
      comentario.estado === "VISIBLE" ? "OCULTO" : "VISIBLE";

    bloqueo.current = true;
    setGuardando(comentario.id);
    setError("");
    setMensaje("");

    try {
      const respuesta = await fetch(
        `${API_URL}/admin/comentarios/${encodeURIComponent(comentario.id)}/estado`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            estado: nuevoEstado,
          }),
        },
      );

      if (respuesta.status === 401 || respuesta.status === 403) {
        setResultado(null);
        setAcceso(
          respuesta.status === 401 ? "sin-sesion" : "prohibido",
        );
        return;
      }

      if (!respuesta.ok) {
        const datos: { message?: string | string[] } =
          await respuesta.json().catch(() => ({}));

        const detalle = Array.isArray(datos.message)
          ? datos.message.join(" ")
          : datos.message;

        setError(detalle ?? "No se pudo cambiar el estado.");
        return;
      }

      setMensaje(
        nuevoEstado === "OCULTO"
          ? "Comentario ocultado. Ya no aparecerá en la consulta pública."
          : "Comentario marcado como visible. Aparecerá si el artículo está publicado.",
      );

      // Volvemos a consultar para respetar el filtro seleccionado.
      setResultado(null);
      setCargando(true);
      setRecarga((valor) => valor + 1);
    } catch {
      setResultado(null);
      setError(
        "No pudimos confirmar el cambio. Actualiza la lista para consultar el estado antes de intentarlo otra vez.",
      );
    } finally {
      bloqueo.current = false;
      setGuardando(null);
    }
  }

  const ocupado = cargando || guardando !== null;

  return (
    <main className={styles.pagina}>
      <div className={styles.contenedor}>
        <Link href="/panel" className={styles.enlace}>
          ← Volver a mi cuenta
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 className={styles.titulo}>Moderación de comentarios</h1>

        <p className={styles.descripcion}>
          Revisa las participaciones de la comunidad. Los comentarios
          ocultos se conservan y puedes volver a mostrarlos.
        </p>

        {mensaje && (
          <p className={styles.exito} role="status">
            {mensaje}
          </p>
        )}

        {error && (
          <div className={styles.aviso}>
            <p role="alert">{error}</p>
            <button
              type="button"
              className={styles.boton}
              disabled={ocupado}
              onClick={() => setRecarga((valor) => valor + 1)}
            >
              Actualizar lista
            </button>
          </div>
        )}

        {acceso === "sin-sesion" && (
          <div className={styles.aviso}>
            <p>
              Debes iniciar sesión con una cuenta administradora.
              Tu sesión anterior puede haber expirado.
            </p>
            <Link href="/login" className={styles.boton}>
              Iniciar sesión
            </Link>
          </div>
        )}

        {acceso === "prohibido" && (
          <div className={styles.aviso} role="alert">
            Esta operación requiere una cuenta administradora. Si ya
            utilizas una, revisa el mensaje del backend antes de continuar.
          </div>
        )}

        {acceso === "permitido" && (
          <div className={styles.herramientas}>
            <label htmlFor="filtro">
              Mostrar comentarios
              <select
                id="filtro"
                value={filtro}
                disabled={ocupado}
                onChange={(event) => {
                  setFiltro(event.target.value as Filtro);
                  setPagina(1);
                  setResultado(null);
                  setCargando(true);
                  setMensaje("");
                }}
              >
                <option value="TODOS">Todos</option>
                <option value="VISIBLE">Visibles</option>
                <option value="OCULTO">Ocultos</option>
              </select>
            </label>

            <button
              type="button"
              className={styles.botonSecundario}
              disabled={ocupado}
              onClick={() => setRecarga((valor) => valor + 1)}
            >
              Actualizar lista
            </button>
          </div>
        )}

        {cargando && <p role="status">Cargando comentarios…</p>}

        {!cargando && acceso === "permitido" && resultado && (
          <>
            <p className={styles.descripcion}>
              {resultado.total} comentario(s) encontrados.
            </p>

            {resultado.comentarios.length === 0 ? (
              <p className={styles.aviso}>
                No hay comentarios con el filtro seleccionado.
              </p>
            ) : (
              <div className={styles.lista}>
                {resultado.comentarios.map((comentario) => (
                  <article
                    key={comentario.id}
                    className={styles.tarjeta}
                  >
                    <header className={styles.encabezado}>
                      <strong>{comentario.usuario.nombre}</strong>

                      <span
                        className={
                          comentario.estado === "VISIBLE"
                            ? styles.visible
                            : styles.oculto
                        }
                      >
                        {comentario.estado === "VISIBLE"
                          ? "Visible"
                          : "Oculto"}
                      </span>
                    </header>

                    <p className={styles.fecha}>
                      {new Date(comentario.creadoEn).toLocaleString(
                        "es-MX",
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "America/Mexico_City",
                        },
                      )}
                    </p>

                    <p className={styles.contenido}>
                      {comentario.contenido}
                    </p>

                    <p className={styles.descripcion}>
                      Artículo:{" "}
                      {comentario.articulo.estado === "PUBLICADO" ? (
                        <Link
                          href={`/articulos/${encodeURIComponent(comentario.articulo.slug)}`}
                          className={styles.enlace}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {comentario.articulo.titulo}
                        </Link>
                      ) : (
                        <>
                          {comentario.articulo.titulo}
                          {" · No publicado"}
                        </>
                      )}
                    </p>

                    <button
                      type="button"
                      className={styles.boton}
                      disabled={ocupado}
                      onClick={() => void cambiarEstado(comentario)}
                    >
                      {guardando === comentario.id
                        ? "Guardando…"
                        : comentario.estado === "VISIBLE"
                          ? "Ocultar comentario"
                          : "Volver a mostrar"}
                    </button>
                  </article>
                ))}
              </div>
            )}

            {resultado.totalPaginas > 1 && (
              <nav
                className={styles.paginacion}
                aria-label="Páginas de comentarios"
              >
                <button
                  type="button"
                  className={styles.botonSecundario}
                  disabled={ocupado || pagina === 1}
                  onClick={() => setPagina((valor) => valor - 1)}
                >
                  Anterior
                </button>

                <span>
                  Página {pagina} de {resultado.totalPaginas}
                </span>

                <button
                  type="button"
                  className={styles.botonSecundario}
                  disabled={
                    ocupado || pagina >= resultado.totalPaginas
                  }
                  onClick={() => setPagina((valor) => valor + 1)}
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}