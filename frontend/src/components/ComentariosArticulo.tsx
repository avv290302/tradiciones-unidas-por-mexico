"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import styles from "./ComentariosArticulo.module.css";
import { usePathname } from "next/navigation";
import { crearEnlaceAuth } from "@/lib/destino-auth";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Comentario = {
  id: string;
  contenido: string;
  creadoEn: string;
  usuario: {
    nombre: string;
  };
};

type Resultado = {
  comentarios: Comentario[];
  total: number;
  totalPaginas: number;
};

type Props = {
  articuloId: string;
};

export default function ComentariosArticulo({ articuloId }: Props) {
      const pathname = usePathname();
  const destino = `${pathname}#comentarios`;
  const enlaceLogin = crearEnlaceAuth("/login", destino);
  const enlaceRegistro = crearEnlaceAuth("/registro", destino);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [pagina, setPagina] = useState(1);
  const [recarga, setRecarga] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorLista, setErrorLista] = useState("");

  const [sesion, setSesion] = useState<
    "cargando" | "activa" | "visitante" | "error"
  >("cargando");

  const [contenido, setContenido] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState("");
  const [mensaje, setMensaje] = useState("");

  const bloqueoEnvio = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function consultarSesion() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (response.status === 401) {
          setSesion("visitante");
          return;
        }

        if (!response.ok) {
          throw new Error("No se pudo consultar la sesión.");
        }

        setSesion("activa");
      } catch {
        if (!controller.signal.aborted) {
          setSesion("error");
        }
      }
    }

    void consultarSesion();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarComentarios() {
      setCargando(true);
      setErrorLista("");

      try {
        const response = await fetch(
          `${API_URL}/articulos/${encodeURIComponent(articuloId)}/comentarios?pagina=${pagina}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error("No se pudieron cargar los comentarios.");
        }

        const datos: Resultado = await response.json();

        if (!controller.signal.aborted) {
          setResultado(datos);
        }
      } catch {
        if (!controller.signal.aborted) {
          setErrorLista("No pudimos cargar los comentarios.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargarComentarios();

    return () => controller.abort();
  }, [articuloId, pagina, recarga]);

  async function publicar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (bloqueoEnvio.current) return;

    setErrorEnvio("");
    setMensaje("");

    const texto = contenido.trim();

    if (texto.length < 2 || texto.length > 2000) {
      setErrorEnvio("Escribe un comentario de entre 2 y 2000 caracteres.");
      return;
    }

    bloqueoEnvio.current = true;
    setEnviando(true);

    try {
      const response = await fetch(
        `${API_URL}/articulos/${encodeURIComponent(articuloId)}/comentarios`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ contenido: texto }),
        },
      );

      if (response.status === 401) {
        setSesion("visitante");
        setErrorEnvio(
          "Tu sesión expiró. Copia tu comentario antes de iniciar sesión nuevamente.",
        );
        return;
      }

      if (!response.ok) {
        const datos = await response.json().catch(() => null);

        const detalle: unknown = datos?.message;

        setErrorEnvio(
          Array.isArray(detalle)
            ? detalle.join(" ")
            : typeof detalle === "string"
              ? detalle
              : "No se pudo publicar el comentario.",
        );

        return;
      }

      setContenido("");
      setMensaje("Tu comentario se publicó correctamente.");
      setPagina(1);
      setRecarga((valor) => valor + 1);
    } catch {
      setErrorEnvio(
        "No pudimos confirmar la publicación. Actualiza la lista antes de intentar enviarlo otra vez.",
      );
    } finally {
      bloqueoEnvio.current = false;
      setEnviando(false);
    }
  }

  return (
  <section
  id="comentarios"
  className={styles.seccion}
  aria-labelledby="titulo-comentarios"
>
      <h2 id="titulo-comentarios" className={styles.titulo}>
        La voz de nuestra comunidad
      </h2>

      <p className={styles.descripcion}>
        Comparte tu opinión con respeto. Evita publicar datos personales
        propios o de otras personas.
      </p>

      {sesion === "cargando" && (
        <p role="status">Consultando tu sesión…</p>
      )}

      {sesion === "error" && (
        <p className={styles.error} role="alert">
          No pudimos comprobar tu sesión. Recarga la página para intentarlo
          nuevamente.
        </p>
      )}

      {sesion === "visitante" && (
        <div className={styles.invitacion}>
          <p>Para comentar, inicia sesión o únete a nuestra comunidad.</p>

          <div className={styles.acciones}>
           <Link href={enlaceLogin} className={styles.boton}>
              Iniciar sesión
            </Link>

            <Link href={enlaceRegistro} className={styles.enlace}>
              Crear una cuenta
            </Link>
          </div>
        </div>
      )}

      {(sesion === "activa" || contenido.length > 0) && (
        <form onSubmit={publicar} className={styles.formulario}>
          <label htmlFor="contenido-comentario">Tu comentario</label>

          <textarea
            id="contenido-comentario"
            value={contenido}
            onChange={(event) => setContenido(event.target.value)}
            placeholder="¿Qué te gustaría compartir sobre este artículo?"
            rows={5}
            minLength={2}
            maxLength={2000}
            required
            disabled={enviando}
            aria-describedby="contador-comentario"
          />

          <span id="contador-comentario" className={styles.contador}>
            {contenido.length}/2000 caracteres
          </span>

          <button
            type="submit"
            className={styles.boton}
            disabled={enviando || sesion !== "activa"}
          >
            {enviando ? "Publicando…" : "Publicar comentario"}
          </button>
        </form>
      )}

      {errorEnvio && (
        <p className={styles.error} role="alert">
          {errorEnvio}
        </p>
      )}

      {mensaje && (
        <p className={styles.exito} role="status">
          {mensaje}
        </p>
      )}

      <div className={styles.encabezadoLista}>
        <h3>Comentarios{resultado ? ` (${resultado.total})` : ""}</h3>

        <button
          type="button"
          className={styles.enlace}
          onClick={() => setRecarga((valor) => valor + 1)}
          disabled={cargando || enviando}
        >
          Actualizar lista
        </button>
      </div>

      {cargando ? (
        <p role="status">Cargando comentarios…</p>
      ) : errorLista ? (
        <p className={styles.error} role="alert">
          {errorLista}
        </p>
      ) : resultado?.comentarios.length === 0 ? (
        <p>Todavía no hay comentarios. Sé el primero en participar.</p>
      ) : (
        <div className={styles.lista}>
          {resultado?.comentarios.map((comentario) => (
            <article key={comentario.id} className={styles.comentario}>
              <header>
                <strong>{comentario.usuario.nombre}</strong>

                <time dateTime={comentario.creadoEn}>
                  {new Date(comentario.creadoEn).toLocaleString("es-MX", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "America/Mexico_City",
                  })}
                </time>
              </header>

              <p>{comentario.contenido}</p>
            </article>
          ))}
        </div>
      )}

      {!cargando && !errorLista && resultado && resultado.totalPaginas > 1 && (
        <nav className={styles.paginacion} aria-label="Páginas de comentarios">
          <button
            type="button"
            className={styles.boton}
            disabled={pagina === 1 || enviando}
            onClick={() => setPagina((valor) => valor - 1)}
          >
            Anterior
          </button>

          <span>
            Página {pagina} de {resultado.totalPaginas}
          </span>

          <button
            type="button"
            className={styles.boton}
            disabled={pagina >= resultado.totalPaginas || enviando}
            onClick={() => setPagina((valor) => valor + 1)}
          >
            Siguiente
          </button>
        </nav>
      )}
    </section>
  );
}