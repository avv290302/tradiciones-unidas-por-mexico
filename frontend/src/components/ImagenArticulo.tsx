"use client";

import { useState } from "react";
import styles from "./ImagenArticulo.module.css";

type Props = {
  src: string | null;
  titulo: string;
  variante?: "tarjeta" | "lectura";
};

export default function ImagenArticulo({
  src,
  titulo,
  variante = "tarjeta",
}: Props) {
  const [urlFallida, setUrlFallida] = useState<string | null>(null);

  if (!src) {
    return null;
  }

  const clase =
    variante === "lectura" ? styles.lectura : styles.tarjeta;

  if (urlFallida === src) {
    return (
      <div className={`${clase} ${styles.noDisponible}`}>
        <span>Imagen no disponible</span>
      </div>
    );
  }

  return (
    <div className={clase}>
      {/* La imagen se carga directamente desde la URL guardada. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Imagen del artículo: ${titulo}`}
        width={1200}
        height={675}
        loading={variante === "tarjeta" ? "lazy" : "eager"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setUrlFallida(src)}
        className={styles.imagen}
      />
    </div>
  );
}