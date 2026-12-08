"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AccesoUsuario from "@/components/AccesoUsuario";
import ComentariosArticulo from "@/components/ComentariosArticulo";
import ImagenArticulo from "@/components/ImagenArticulo";
import VideoArticulo from "@/components/VideoArticulo";
import styles from "../../page.module.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Articulo = {
  id: string;
  titulo: string;
  resumen: string;
  contenido: string;
  imagenUrl: string | null;
  publicadoEn: string | null;
  videoUrl: string | null;
};

export default function ArticuloPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.pagina}>
          <main className={styles.lectura}>
            <p className={styles.vacio} role="status">
              Cargando artículo...
            </p>
          </main>
        </div>
      }
    >
      <ContenidoArticulo />
    </Suspense>
  );
}

function ContenidoArticulo() {
  const { slug } = useParams<{ slug: string }>();

  const [articulo, setArticulo] = useState<Articulo | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setArticulo(null);
      setError("");

      try {
        const respuesta = await fetch(
          `${API_URL}/articulos/${encodeURIComponent(slug)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (respuesta.status === 404) {
          if (!controller.signal.aborted) {
            setError("Este artículo no existe o no está publicado.");
          }
          return;
        }

        if (!respuesta.ok) {
          throw new Error("No se pudo cargar el artículo.");
        }

        const datos: { articulo: Articulo } =
          await respuesta.json();

        if (!controller.signal.aborted) {
          setArticulo(datos.articulo);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("No pudimos cargar el artículo. Intenta nuevamente.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargar();

    return () => controller.abort();
  }, [slug, intento]);

  return (
    <div className={styles.pagina}>
      <header className={styles.encabezado}>
        <Link
          href="/"
          className={styles.identidad}
          aria-label="Tradiciones Unidas por México, inicio"
        >
          <Image
            src="/logo-tradiciones.webp"
            alt=""
            width={96}
            height={96}
            className={styles.logotipo}
          />

          <div className={styles.nombreMarca}>
            <span>Tradiciones Unidas</span>
            <small>POR MÉXICO</small>
          </div>
        </Link>

        <AccesoUsuario className={styles.acceso} />
      </header>

      <main className={styles.lectura}>
        <Link href="/" className={styles.enlaceArticulo}>
          ← Volver a las publicaciones
        </Link>

        {cargando && (
          <p className={styles.vacio} role="status">
            Cargando artículo...
          </p>
        )}

        {error && (
          <div className={styles.vacio}>
            <p role="alert">{error}</p>

            <button
              type="button"
              className={styles.boton}
              onClick={() => setIntento((valor) => valor + 1)}
            >
              Reintentar
            </button>
          </div>
        )}

        {!cargando && articulo && (
          <article>
            <h1 className={styles.tituloArticulo}>
              {articulo.titulo}
            </h1>

            {articulo.publicadoEn && (
              <p className={styles.fechaArticulo}>
                Publicado el{" "}
                <time dateTime={articulo.publicadoEn}>
                  {new Date(articulo.publicadoEn).toLocaleDateString(
                    "es-MX",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "America/Mexico_City",
                    },
                  )}
                </time>
              </p>
            )}

            <p className={styles.resumenArticulo}>
              {articulo.resumen}
            </p>

            <ImagenArticulo
              key={`imagen-${articulo.id}`}
              src={articulo.imagenUrl}
              titulo={articulo.titulo}
              variante="lectura"
            />

            <div className={styles.cuerpoArticulo}>
              {articulo.contenido}
            </div>

            <VideoArticulo
              key={articulo.videoUrl ?? "sin-video"}
              url={articulo.videoUrl}
              titulo={articulo.titulo}
            />

            <ComentariosArticulo
              key={`comentarios-${articulo.id}`}
              articuloId={articulo.id}
            />
          </article>
        )}
      </main>

      <footer className={styles.pie}>
        Desde Zacatecas, unidos por las tradiciones de México.
      </footer>
    </div>
  );
}