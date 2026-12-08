"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "../comentarios/comentarios.module.css";
import editor from "./articulos.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Estado = "BORRADOR" | "PUBLICADO" | "ARCHIVADO";
type Filtro = "TODOS" | Estado;

type Categoria =
  | "GENERAL"
  | "GALLICULTURA"
  | "TAUROMAQUIA"
  | "CHARRERIA"
  | "CARRERAS_DE_CABALLOS";

type Articulo = {
  id: string;
  titulo: string;
  slug: string;
  resumen: string;
  categoria: Categoria;
  estado: Estado;
  imagenUrl: string | null;
  videoUrl: string | null;
  autor: {
    nombre: string;
  };
};

type ArticuloCompleto = Articulo & {
  contenido: string;
};

type Resultado = {
  articulos: Articulo[];
  total: number;
  totalPaginas: number;
};

type Formulario = {
  id: string;
  titulo: string;
  resumen: string;
  contenido: string;
  categoria: Categoria;
  estado: Estado;
  imagenUrl: string;
  videoUrl: string;
};

const etiquetasEstado: Record<Estado, string> = {
  BORRADOR: "Borrador",
  PUBLICADO: "Publicado",
  ARCHIVADO: "Archivado",
};

async function leerError(respuesta: Response): Promise<string> {
  const datos: { message?: string | string[] } =
    await respuesta.json().catch(() => ({}));

  return Array.isArray(datos.message)
    ? datos.message.join(" ")
    : datos.message ?? "No se pudo completar la operación.";
}

export default function AdministrarArticulosPage() {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [pagina, setPagina] = useState(1);
  const [recarga, setRecarga] = useState(0);

  const [cargando, setCargando] = useState(true);
  const [abriendo, setAbriendo] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [problemaAcceso, setProblemaAcceso] = useState("");

  const bloqueo = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");
      setProblemaAcceso("");
      setResultado(null);

      const parametros = new URLSearchParams({
        pagina: String(pagina),
      });

      if (filtro !== "TODOS") {
        parametros.set("estado", filtro);
      }

      try {
        const respuesta = await fetch(
          `${API_URL}/admin/articulos?${parametros.toString()}`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        if (respuesta.status === 401 || respuesta.status === 403) {
          setProblemaAcceso(
            respuesta.status === 401
              ? "Debes iniciar sesión con una cuenta administradora."
              : "No tienes permiso para consultar estos artículos.",
          );
          return;
        }

        if (!respuesta.ok) {
          throw new Error(await leerError(respuesta));
        }

        const datos: Resultado = await respuesta.json();

        if (controller.signal.aborted) return;

        const ultimaPagina = Math.max(1, datos.totalPaginas);

        if (pagina > ultimaPagina) {
          setPagina(ultimaPagina);
          return;
        }

        setResultado(datos);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "No pudimos cargar los artículos.",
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

  async function abrirEditor(id: string) {
    if (bloqueo.current) return;

    bloqueo.current = true;
    setAbriendo(true);
    setError("");
    setMensaje("");
    setProblemaAcceso("");

    try {
      const respuesta = await fetch(
        `${API_URL}/admin/articulos/${encodeURIComponent(id)}`,
        {
          credentials: "include",
          cache: "no-store",
        },
      );

      if (respuesta.status === 401 || respuesta.status === 403) {
        setResultado(null);
        setProblemaAcceso(
          "Necesitas una sesión administradora válida para editar.",
        );
        return;
      }

      if (!respuesta.ok) {
        throw new Error(await leerError(respuesta));
      }

      const datos: { articulo: ArticuloCompleto } =
        await respuesta.json();

      const articulo = datos.articulo;

      setFormulario({
        id: articulo.id,
        titulo: articulo.titulo,
        resumen: articulo.resumen,
        contenido: articulo.contenido,
        categoria: articulo.categoria,
        estado: articulo.estado,
        imagenUrl: articulo.imagenUrl ?? "",
        videoUrl: articulo.videoUrl ?? "",
      });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos abrir el artículo.",
      );
    } finally {
      bloqueo.current = false;
      setAbriendo(false);
    }
  }

  function cambiarCampo<K extends keyof Formulario>(
    campo: K,
    valor: Formulario[K],
  ) {
    setFormulario((actual) =>
      actual ? { ...actual, [campo]: valor } : actual,
    );
  }

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!formulario || bloqueo.current) return;

    bloqueo.current = true;
    setGuardando(true);
    setError("");
    setMensaje("");
    setProblemaAcceso("");

    try {
      const respuesta = await fetch(
        `${API_URL}/admin/articulos/${encodeURIComponent(formulario.id)}`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            titulo: formulario.titulo.trim(),
            resumen: formulario.resumen.trim(),
            contenido: formulario.contenido.trim(),
            categoria: formulario.categoria,
            estado: formulario.estado,
            imagenUrl: formulario.imagenUrl.trim() || null,
            videoUrl: formulario.videoUrl.trim() || null,
          }),
        },
      );

      if (respuesta.status === 401 || respuesta.status === 403) {
        setProblemaAcceso(
          "No pudimos autorizar el guardado. Inicia sesión con una cuenta administradora en otra pestaña y vuelve a intentarlo. Tus cambios permanecen en el formulario.",
        );
        return;
      }

      if (!respuesta.ok) {
        setError(await leerError(respuesta));
        return;
      }

      setMensaje(
        formulario.estado === "PUBLICADO"
          ? "Artículo guardado y publicado."
          : formulario.estado === "ARCHIVADO"
            ? "Artículo archivado. Ya no aparece en la consulta pública."
            : "Borrador guardado. No aparece en la consulta pública.",
      );

      setFormulario(null);
      setResultado(null);
      setCargando(true);
      setPagina(1);
      setRecarga((valor) => valor + 1);
    } catch {
      setError(
        "No pudimos confirmar el guardado. Conservamos tus cambios aquí; consulta el artículo en otra pestaña antes de volver a enviarlos.",
      );
    } finally {
      bloqueo.current = false;
      setGuardando(false);
    }
  }

  const ocupado = cargando || abriendo || guardando;

  return (
    <main className={styles.pagina}>
      <div className={styles.contenedor}>
        <Link href="/panel" className={styles.enlace}>
          ← Volver a mi cuenta
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 className={styles.titulo}>
          {formulario ? "Editar artículo" : "Administrar artículos"}
        </h1>

        <p className={styles.descripcion}>
          Consulta tus publicaciones, prepara borradores y administra
          el contenido de la comunidad.
        </p>

        {mensaje && (
          <p className={styles.exito} role="status">
            {mensaje}
          </p>
        )}

        {error && (
          <p className={styles.aviso} role="alert">
            {error}
          </p>
        )}

        {problemaAcceso && (
          <div className={styles.aviso} role="alert">
            <p>{problemaAcceso}</p>
            <Link
              href="/login"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.enlace}
            >
              Iniciar sesión en otra pestaña
            </Link>
          </div>
        )}

        {formulario ? (
          <form onSubmit={guardar} className={styles.tarjeta}>
            <fieldset
              disabled={guardando}
              className={editor.formulario}
            >
              <legend>Contenido del artículo</legend>

              <label htmlFor="titulo">Título</label>
              <input
                id="titulo"
                value={formulario.titulo}
                onChange={(event) =>
                  cambiarCampo("titulo", event.target.value)
                }
                minLength={5}
                maxLength={180}
                required
              />

              <label htmlFor="resumen">Resumen</label>
              <textarea
                id="resumen"
                value={formulario.resumen}
                onChange={(event) =>
                  cambiarCampo("resumen", event.target.value)
                }
                rows={3}
                minLength={10}
                maxLength={500}
                required
              />

              <label htmlFor="contenido">Contenido</label>
              <textarea
                id="contenido"
                value={formulario.contenido}
                onChange={(event) =>
                  cambiarCampo("contenido", event.target.value)
                }
                rows={12}
                minLength={20}
                maxLength={50000}
                required
              />

              <label htmlFor="categoria">Categoría</label>
              <select
                id="categoria"
                value={formulario.categoria}
                onChange={(event) =>
                  cambiarCampo(
                    "categoria",
                    event.target.value as Categoria,
                  )
                }
              >
                <option value="GENERAL">General</option>
                <option value="GALLICULTURA">Gallicultura</option>
                <option value="TAUROMAQUIA">Tauromaquia</option>
                <option value="CHARRERIA">Charrería</option>
                <option value="CARRERAS_DE_CABALLOS">
                  Carreras de caballos
                </option>
              </select>

              <label htmlFor="imagen">URL de imagen (opcional)</label>
              <input
                id="imagen"
                type="url"
                placeholder="https://..."
                value={formulario.imagenUrl}
                onChange={(event) =>
                  cambiarCampo("imagenUrl", event.target.value)
                }
                maxLength={2048}
                pattern="https://.*"
                aria-describedby="ayuda-imagen"
              />
              <small id="ayuda-imagen">
                Déjalo vacío para quitar la imagen asociada.
              </small>
<label htmlFor="video">Video de YouTube (opcional)</label>
<input
  id="video"
  type="url"
  placeholder="https://www.youtube.com/watch?v=..."
  value={formulario.videoUrl}
  onChange={(event) =>
    cambiarCampo("videoUrl", event.target.value)
  }
  maxLength={2048}
  pattern="https://.*"
  aria-describedby="ayuda-video"
/>
<small id="ayuda-video">
  Pega un enlace de YouTube. Déjalo vacío para quitar el video
  asociado al artículo.
</small>
              <label htmlFor="estado">Estado al guardar</label>
              <select
                id="estado"
                value={formulario.estado}
                onChange={(event) =>
                  cambiarCampo("estado", event.target.value as Estado)
                }
              >
                <option value="BORRADOR">Borrador</option>
                <option value="PUBLICADO">Publicado</option>
                <option value="ARCHIVADO">Archivado</option>
              </select>

              <p className={styles.descripcion}>
                Solo los artículos publicados aparecen en el sitio
                público. Archivar conserva el contenido y sus comentarios.
              </p>

              <div className={editor.acciones}>
                <button type="submit" className={styles.boton}>
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </button>

                <button
                  type="button"
                  className={styles.botonSecundario}
                  onClick={() => {
                    if (
                      window.confirm(
                        "¿Salir del editor? Se descartarán los cambios sin guardar.",
                      )
                    ) {
                      setFormulario(null);
                      setError("");
                      setProblemaAcceso("");
                      setRecarga((valor) => valor + 1);
                    }
                  }}
                >
                  Cancelar edición
                </button>
              </div>
            </fieldset>
          </form>
        ) : (
          <>
            <div className={styles.herramientas}>
              <label htmlFor="filtro">
                Filtrar por estado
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
                  <option value="BORRADOR">Borradores</option>
                  <option value="PUBLICADO">Publicados</option>
                  <option value="ARCHIVADO">Archivados</option>
                </select>
              </label>

              <div className={editor.acciones}>
                <button
                  type="button"
                  className={styles.botonSecundario}
                  disabled={ocupado}
                  onClick={() => setRecarga((valor) => valor + 1)}
                >
                  Actualizar lista
                </button>

                <Link
                  href="/admin/articulos/nuevo"
                  className={styles.boton}
                >
                  Crear artículo
                </Link>
              </div>
            </div>

            {cargando && <p role="status">Cargando artículos…</p>}
            {abriendo && <p role="status">Abriendo editor…</p>}

            {!cargando && resultado && (
              <>
                <p className={styles.descripcion}>
                  {resultado.total} artículo(s) encontrados.
                </p>

                {resultado.articulos.length === 0 ? (
                  <p className={styles.aviso}>
                    No hay artículos con este filtro.
                  </p>
                ) : (
                  <div className={styles.lista}>
                    {resultado.articulos.map((articulo) => (
                      <article
                        key={articulo.id}
                        className={styles.tarjeta}
                      >
                        <div className={styles.encabezado}>
                          <h2 className={editor.tituloArticulo}>
                            {articulo.titulo}
                          </h2>
                          <span
                            className={
                              articulo.estado === "PUBLICADO"
                                ? styles.visible
                                : styles.oculto
                            }
                          >
                            {etiquetasEstado[articulo.estado]}
                          </span>
                        </div>

                        <p className={styles.descripcion}>
                          {articulo.resumen}
                        </p>

                        <p className={styles.fecha}>
                          Autor: {articulo.autor.nombre}
                        </p>

                        <div className={editor.acciones}>
                          <button
                            type="button"
                            className={styles.boton}
                            disabled={ocupado}
                            onClick={() =>
                              void abrirEditor(articulo.id)
                            }
                          >
                            Editar artículo
                          </button>

                          {articulo.estado === "PUBLICADO" && (
                            <Link
                              href={`/articulos/${encodeURIComponent(articulo.slug)}`}
                              className={styles.enlace}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Ver publicación
                            </Link>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {resultado.totalPaginas > 1 && (
                  <nav
                    className={styles.paginacion}
                    aria-label="Páginas de artículos"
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
          </>
        )}
      </div>
    </main>
  );
}