"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "../../../login/login.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function NuevoArticuloPage() {
  const router = useRouter();

  const [autorizado, setAutorizado] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [resumen, setResumen] = useState("");
  const [contenido, setContenido] = useState("");
  const [categoria, setCategoria] = useState("GENERAL");
  const [estado, setEstado] = useState("BORRADOR");
  const [imagenUrl, setImagenUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function verificarAcceso() {
      try {
        const respuesta = await fetch(`${API_URL}/auth/me`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (respuesta.status === 401) {
          router.replace("/login");
          return;
        }

        if (!respuesta.ok) {
          throw new Error("No se pudo comprobar la sesión.");
        }

        const datos: { usuario: { rol: string } } =
          await respuesta.json();

        if (controller.signal.aborted) return;

        if (datos.usuario.rol !== "ADMIN") {
          setError("Esta pantalla está disponible para administradores.");
          return;
        }

        setAutorizado(true);
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "No pudimos comprobar tu acceso. Recarga la página para intentar nuevamente.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setVerificando(false);
        }
      }
    }

    void verificarAcceso();

    return () => controller.abort();
  }, [router]);

  async function guardarArticulo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (guardando || guardado) return;

    setError("");
    setMensaje("");
    setGuardando(true);

    try {
      const respuesta = await fetch(`${API_URL}/articulos`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          titulo,
          resumen,
          contenido,
          categoria,
          estado,
          videoUrl: videoUrl.trim() || null,
          ...(imagenUrl.trim()
            ? { imagenUrl: imagenUrl.trim() }
            : {}),
        }),
      });

      if (respuesta.status === 401) {
        setError(
          "Tu sesión expiró. Inicia sesión en otra pestaña y vuelve a guardar; tu texto permanece aquí.",
        );
        return;
      }

      if (respuesta.status === 403) {
        setError("Tu cuenta no tiene permiso para crear artículos.");
        return;
      }

      const datos: { mensaje?: string; message?: string | string[] } =
        await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        const detalle = Array.isArray(datos.message)
          ? datos.message.join(" ")
          : datos.message;

        setError(detalle ?? "No pudimos guardar el artículo.");
        return;
      }

      setGuardado(true);
      setMensaje(datos.mensaje ?? "Artículo guardado correctamente.");
    } catch {
      setError(
        "Se perdió la conexión. Comprueba si el artículo se guardó antes de volver a enviarlo.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className={styles.pagina}>
      <section className={`${styles.tarjeta} ${styles.editor}`}>
        <Link href="/panel" className={styles.volver}>
          ← Volver a mi cuenta
        </Link>

        <p className={styles.marca}>ADMINISTRACIÓN</p>
        <h1 className={styles.titulo}>Crear artículo</h1>

        {verificando && (
          <p className={styles.descripcion} role="status">
            Comprobando tu acceso...
          </p>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {guardado ? (
          <div className={styles.formulario}>
            <p className={styles.exito} role="status">
              {mensaje}
            </p>

            <Link href="/panel" className={styles.enlaceBoton}>
              Volver a mi cuenta
            </Link>
          </div>
        ) : (
          autorizado && (
            <form
              className={styles.formulario}
              onSubmit={guardarArticulo}
              aria-busy={guardando}
            >
              <fieldset
                className={styles.camposEditor}
                disabled={guardando}
              >
                <div className={styles.campo}>
                  <label htmlFor="titulo">Título</label>
                  <input
                    id="titulo"
                    value={titulo}
                    onChange={(event) => setTitulo(event.target.value)}
                    minLength={5}
                    maxLength={180}
                    required
                  />
                </div>

                <div className={styles.campo}>
                  <label htmlFor="categoria">Tradición</label>
                  <select
                    id="categoria"
                    value={categoria}
                    onChange={(event) => setCategoria(event.target.value)}
                  >
                    <option value="GENERAL">General</option>
                    <option value="GALLICULTURA">Gallicultura</option>
                    <option value="TAUROMAQUIA">Tauromaquia</option>
                    <option value="CHARRERIA">Charrería</option>
                    <option value="CARRERAS_DE_CABALLOS">
                      Carreras de caballos
                    </option>
                  </select>
                </div>

                <div className={styles.campo}>
                  <label htmlFor="resumen">Resumen</label>
                  <textarea
                    id="resumen"
                    rows={3}
                    value={resumen}
                    onChange={(event) => setResumen(event.target.value)}
                    minLength={10}
                    maxLength={500}
                    required
                  />
                </div>

                <div className={styles.campo}>
                  <label htmlFor="contenido">Contenido del artículo</label>
                  <textarea
                    id="contenido"
                    rows={12}
                    value={contenido}
                    onChange={(event) => setContenido(event.target.value)}
                    minLength={20}
                    maxLength={50000}
                    required
                  />
                  <small>
                    Escribe texto normal y separa los párrafos con saltos
                    de línea.
                  </small>
                </div>

                <div className={styles.campo}>
                  <label htmlFor="imagen">Imagen de portada — opcional</label>
                  <input
                    id="imagen"
                    type="url"
                    placeholder="https://..."
                    value={imagenUrl}
                    onChange={(event) => setImagenUrl(event.target.value)}
                    maxLength={2048}
                    pattern="https://.*"
                  />
                  <small>
                    Por ahora utiliza una dirección HTTPS de una imagen
                    que tengas permiso para publicar.
                  </small>
                </div>
                
<div className={styles.campo}>
  <label htmlFor="video">Video de YouTube (opcional)</label>
  <input
    id="video"
    type="url"
    placeholder="https://www.youtube.com/watch?v=..."
    value={videoUrl}
    onChange={(event) => setVideoUrl(event.target.value)}
    maxLength={2048}
    pattern="https://.*"
    aria-describedby="ayuda-video"
  />
  <small id="ayuda-video">
    Pega el enlace de un video de YouTube. También puedes usar
    enlaces de youtu.be o Shorts.
  </small>
</div>
                <div className={styles.campo}>
                  <label htmlFor="estado">Estado</label>
                  <select
                    id="estado"
                    value={estado}
                    onChange={(event) => setEstado(event.target.value)}
                  >
                    <option value="BORRADOR">
                      Borrador — solo para administración
                    </option>
                    <option value="PUBLICADO">
                      Publicado — visible para visitantes
                    </option>
                  </select>
                </div>

                <button type="submit" className={styles.boton}>
                  {guardando
                    ? "Guardando..."
                    : estado === "PUBLICADO"
                      ? "Publicar artículo"
                      : "Guardar borrador"}
                </button>
              </fieldset>
            </form>
          )
        )}
      </section>
    </main>
  );
}