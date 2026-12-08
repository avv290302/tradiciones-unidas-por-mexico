"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ImagenArticulo from "@/components/ImagenArticulo";
import styles from "@/app/page.module.css";

type Articulo = {
  id: string;
  titulo: string;
  slug: string;
  resumen: string;
  categoria: string;
  imagenUrl: string | null;
};

type Resultado = {
  articulos: Articulo[];
  total: number;
  totalPaginas: number;
};

type Props = {
  categoria: string;
  onCategoriaChange: (categoria: string) => void;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const categorias: Record<string, string> = {
  GENERAL: "General",
  GALLICULTURA: "Gallicultura",
  TAUROMAQUIA: "Tauromaquia",
  CHARRERIA: "Charrería",
  CARRERAS_DE_CABALLOS: "Carreras de caballos",
};

export default function ListaArticulos({
  categoria,
  onCategoriaChange,
}: Props) {
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");
      setResultado(null);

      const parametros = new URLSearchParams({
        pagina: String(pagina),
      });

      if (categoria !== "TODAS") {
        parametros.set("categoria", categoria);
      }

      try {
        const respuesta = await fetch(
          `${API_URL}/articulos?${parametros.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!respuesta.ok) {
          throw new Error("No se pudieron cargar las publicaciones.");
        }

        const datos: Resultado = await respuesta.json();

        if (controller.signal.aborted) return;

        const ultimaPagina = Math.max(1, datos.totalPaginas);

        if (pagina > ultimaPagina) {
          setPagina(ultimaPagina);
          return;
        }

        setResultado(datos);
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "No pudimos cargar las publicaciones. Intenta nuevamente.",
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
  }, [pagina, categoria, intento]);

  function cambiarPagina(valor: number) {
    setPagina(valor);
    setResultado(null);
    setError("");
    setCargando(true);
  }

  function reintentar() {
    setCargando(true);
    setError("");
    setIntento((valor) => valor + 1);
  }

  return (
    <div>
      <div className={styles.filtrosPublicaciones}>
        <label htmlFor="filtro-tradicion">
          Filtrar por tradición
        </label>

        <select
          id="filtro-tradicion"
          value={categoria}
          onChange={(event) =>
            onCategoriaChange(event.target.value)
          }
          aria-controls="resultados-publicaciones"
        >
          <option value="TODAS">Todas las tradiciones</option>

          {Object.entries(categorias).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
      </div>

      <div
        id="resultados-publicaciones"
        aria-busy={cargando}
      >
        {cargando && (
          <p className={styles.vacio} role="status">
            Cargando publicaciones...
          </p>
        )}

        {!cargando && error && (
          <div className={styles.vacio}>
            <p role="alert">{error}</p>

            <button
              type="button"
              className={styles.boton}
              onClick={reintentar}
            >
              Reintentar
            </button>
          </div>
        )}

        {!cargando && !error && resultado && (
          <>
            <p className={styles.conteoPublicaciones} role="status">
              {resultado.total}{" "}
              {resultado.total === 1
                ? "publicación encontrada"
                : "publicaciones encontradas"}
              {categoria !== "TODAS"
                ? ` en ${categorias[categoria] ?? categoria}`
                : ""}
              .
            </p>

            {resultado.articulos.length === 0 ? (
              <p className={styles.vacio}>
                {categoria === "TODAS"
                  ? "Todavía no hay publicaciones disponibles."
                  : "Todavía no hay publicaciones de esta tradición. Puedes elegir otra categoría."}
              </p>
            ) : (
              <div className={styles.listaArticulos}>
                {resultado.articulos.map((articulo) => (
                  <article
                    key={articulo.id}
                    className={styles.tarjetaArticulo}
                  >
                    <ImagenArticulo
                      src={articulo.imagenUrl}
                      titulo={articulo.titulo}
                      variante="tarjeta"
                    />

                    <p className={styles.etiqueta}>
                      {categorias[articulo.categoria] ??
                        articulo.categoria}
                    </p>

                    <h3>{articulo.titulo}</h3>

                    <p>{articulo.resumen}</p>

                    <Link
                      href={`/articulos/${encodeURIComponent(articulo.slug)}`}
                      className={styles.enlaceArticulo}
                    >
                      Leer artículo →
                    </Link>
                  </article>
                ))}
              </div>
            )}

            {resultado.totalPaginas > 1 && (
              <nav
                className={styles.paginacion}
                aria-label="Páginas de publicaciones"
              >
                <button
                  type="button"
                  className={styles.acceso}
                  disabled={pagina === 1}
                  onClick={() => cambiarPagina(pagina - 1)}
                >
                  Anterior
                </button>

                <span>
                  Página {pagina} de {resultado.totalPaginas}
                </span>

                <button
                  type="button"
                  className={styles.acceso}
                  disabled={pagina >= resultado.totalPaginas}
                  onClick={() => cambiarPagina(pagina + 1)}
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}