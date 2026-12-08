"use client";

import { useState } from "react";
import styles from "./VideoArticulo.module.css";

type Props = {
  url: string | null;
  titulo: string;
};

function obtenerIdYoutube(value: string): string | null {
  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return null;
    }

    let videoId: string | null = null;

    if (url.hostname === "youtu.be") {
      const coincidencia = url.pathname.match(
        /^\/([A-Za-z0-9_-]{11})\/?$/,
      );

      videoId = coincidencia?.[1] ?? null;
    } else if (
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(
        url.hostname,
      )
    ) {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v");
      } else {
        const coincidencia = url.pathname.match(
          /^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/,
        );

        videoId = coincidencia?.[1] ?? null;
      }
    }

    return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
      ? videoId
      : null;
  } catch {
    return null;
  }
}

export default function VideoArticulo({ url, titulo }: Props) {
  const [videoActivado, setVideoActivado] = useState<string | null>(
    null,
  );

  if (!url) return null;

  const videoId = obtenerIdYoutube(url);

  if (!videoId) {
    return (
      <p className={styles.aviso}>
        El enlace del video no es válido.
      </p>
    );
  }

  const enlaceYoutube =
    `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <section className={styles.seccion} aria-label="Video del artículo">
      <h2 className={styles.titulo}>Conoce más en video</h2>

      {videoActivado === videoId ? (
        <div className={styles.reproductor}>
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={`Video: ${titulo}`}
            width={800}
            height={450}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : (
        <div className={styles.presentacion}>
          <p>
            Este artículo incluye un video de YouTube.
          </p>

          <button
            type="button"
            className={styles.boton}
            onClick={() => setVideoActivado(videoId)}
          >
            Cargar video
          </button>

          <small>
            Al cargarlo, tu navegador se conectará con YouTube.
          </small>
        </div>
      )}

      <p className={styles.ayuda}>
        Si el video no se puede reproducir aquí,{" "}
        <a
          href={enlaceYoutube}
          target="_blank"
          rel="noopener noreferrer"
        >
          ábrelo en YouTube
        </a>
        .
      </p>
    </section>
  );
}