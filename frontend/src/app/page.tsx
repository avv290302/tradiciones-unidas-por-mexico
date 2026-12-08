"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import styles from "./page.module.css";
import AccesoUsuario from "@/components/AccesoUsuario";
import ListaArticulos from "@/components/ListaArticulos";

const tradiciones = [
  {
    valor: "GALLICULTURA",
    nombre: "Gallicultura",
    imagen: "/tradiciones/gallicultura.webp",
  },
  {
    valor: "TAUROMAQUIA",
    nombre: "Tauromaquia",
    imagen: "/tradiciones/tauromaquia.webp",
  },
  {
    valor: "CHARRERIA",
    nombre: "Charrería",
    imagen: "/tradiciones/charreria.webp",
  },
  {
    valor: "CARRERAS_DE_CABALLOS",
    nombre: "Carreras de caballos",
    imagen: "/tradiciones/carreras.webp",
  },
];

export default function HomePage() {
  const [categoria, setCategoria] = useState("TODAS");

  function seleccionarTradicion(valor: string) {
    setCategoria(valor);

    const reducirMovimiento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const publicaciones = document.getElementById("publicaciones");

    publicaciones?.focus({ preventScroll: true });

    publicaciones?.scrollIntoView({
      behavior: reducirMovimiento ? "auto" : "smooth",
      block: "start",
    });
  }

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

      <main>
        <section className={styles.portada}>
          <div>
            <p className={styles.etiqueta}>
              NUESTRAS RAÍCES, NUESTRA IDENTIDAD
            </p>

            <h1>
              Tradiciones Unidas
              <span>por México</span>
            </h1>

            <p className={styles.descripcion}>
              Un espacio para conocer, compartir y mantener vivas
              las tradiciones culturales de México.
            </p>

            <a href="#tradiciones" className={styles.boton}>
              Conoce nuestras tradiciones
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className={styles.ilustracion} aria-hidden="true">
            <div className={styles.sol} />
            <div className={styles.arcoExterior} />
            <div className={styles.arcoInterior} />
            <span>RAÍCES QUE NOS CONECTAN</span>
          </div>
        </section>

        <section id="tradiciones" className={styles.contenido}>
          <p className={styles.etiqueta}>CULTURA QUE NOS UNE</p>

          <h2>Conoce nuestras tradiciones</h2>

          <p className={styles.descripcion}>
            Selecciona una tradición y descubre las publicaciones
            de nuestra comunidad.
          </p>

          <div className={styles.botonesTradiciones}>
            {tradiciones.map((tradicion, indice) => (
              <button
                key={tradicion.valor}
                type="button"
                className={styles.botonTradicionVisual}
                aria-pressed={categoria === tradicion.valor}
                aria-controls="publicaciones"
                onClick={() =>
                  seleccionarTradicion(tradicion.valor)
                }
              >
                <span className={styles.ilustracionTradicion}>
                  <Image
                    src={tradicion.imagen}
                    alt=""
                    fill
                    sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 25vw"
                    className={styles.imagenTradicionVisual}
                  />
                </span>

                <span className={styles.textoTradicionVisual}>
                  <span className={styles.indiceTradicionVisual}>
                    0{indice + 1}
                  </span>

                  <span className={styles.tituloTradicionVisual}>
                    {tradicion.nombre}
                  </span>

                  <span className={styles.enlaceTradicionVisual}>
                    Ver publicaciones
                    <span aria-hidden="true">↗</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section
          id="publicaciones"
          className={styles.contenido}
          tabIndex={-1}
          aria-labelledby="titulo-publicaciones"
        >
          <p className={styles.etiqueta}>
            INFORMACIÓN Y COMUNIDAD
          </p>

          <h2 id="titulo-publicaciones">Publicaciones</h2>

          <ListaArticulos
            key={categoria}
            categoria={categoria}
            onCategoriaChange={setCategoria}
          />
        </section>
      </main>

      <footer className={styles.pie}>
        Tradiciones Unidas por México · Nuestra cultura, nuestra
        comunidad.
      </footer>
    </div>
  );
}