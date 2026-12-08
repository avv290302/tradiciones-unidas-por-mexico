"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./estadisticas.module.css";
import AccesoUsuario from "@/components/AccesoUsuario";
import ExportarEstadisticas from "@/components/ExportarEstadisticas";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type Conteo = {
  clave: string;
  etiqueta: string;
  cantidad: number;
  porcentaje?: number;
};

type CategoriaContenido = {
  clave: string;
  etiqueta: string;
  total: number;
  publicados: number;
  borradores: number;
  archivados: number;
};

export type Estadisticas = {
  generadoEn: string;
  versionAviso: string;
  alcance: {
    personas: string;
    comentarios: string;
    registrosPorMes: string;
    zonaHoraria: string;
    advertencia: string;
  };
  contenido: {
    totalArticulos: number;
    porEstado: Conteo[];
    porCategoria: CategoriaContenido[];
  };
  comunidad: {
    totalParticipantes: number;
    correosVerificados: number;
    porcentajeCorreosVerificados: number;
    porEdad: Conteo[];
    porSexo: Conteo[];
    porTradicion: Conteo[];
    registrosPorMes: {
      mes: string;
      cantidad: number;
    }[];
  };
  cruces: {
    tradicionPorEdad: {
      clave: string;
      etiqueta: string;
      total: number;
      edades: Conteo[];
    }[];
    tradicionPorSexo: {
      clave: string;
      etiqueta: string;
      total: number;
      sexos: Conteo[];
    }[];
  };
  participacion: {
    usuariosQueComentaron: number;
    porcentajeUsuariosQueComentaron: number;
    totalComentarios: number;
    comentariosPorCategoria: Conteo[];
    articulosMasComentados: {
      titulo: string;
      slug: string;
      categoria: string;
      comentarios: number;
    }[];
  };
};

const formatoNumero = new Intl.NumberFormat("es-MX", {
  maximumFractionDigits: 1,
});

function numero(valor: number) {
  return formatoNumero.format(valor);
}

function nombreMes(valor: string) {
  const [anio, mes] = valor.split("-").map(Number);

  return new Intl.DateTimeFormat("es-MX", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(anio, mes - 1, 1)));
}

function TarjetaDato({
  titulo,
  valor,
  detalle,
}: {
  titulo: string;
  valor: number;
  detalle: string;
}) {
  return (
    <article className={styles.indicador}>
      <h3>{titulo}</h3>
      <strong>{numero(valor)}</strong>
      <p>{detalle}</p>
    </article>
  );
}

function GraficaBarras({
  titulo,
  descripcion,
  datos,
}: {
  titulo: string;
  descripcion: string;
  datos: Conteo[];
}) {
  const maximo = Math.max(1, ...datos.map((dato) => dato.cantidad));
  const hayDatos = datos.some((dato) => dato.cantidad > 0);

  return (
    <section className={styles.tarjeta}>
      <h3>{titulo}</h3>
      <p className={styles.descripcion}>{descripcion}</p>

      {!hayDatos && (
        <p className={styles.sinDatos}>
          Todavía no hay datos para esta gráfica.
        </p>
      )}

      <ul className={styles.barras}>
        {datos.map((dato) => (
          <li key={dato.clave}>
            <div className={styles.etiquetaBarra}>
              <span>{dato.etiqueta}</span>
              <strong>
                {numero(dato.cantidad)}
                {dato.porcentaje !== undefined && (
                  <small> · {numero(dato.porcentaje)}%</small>
                )}
              </strong>
            </div>

            <div className={styles.pista} aria-hidden="true">
              <div
                className={styles.relleno}
                style={{
                  width: `${(dato.cantidad / maximo) * 100}%`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function EstadisticasPage() {
  const [datos, setDatos] = useState<Estadisticas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [estadoAcceso, setEstadoAcceso] = useState<
    "permitido" | "sin-sesion" | "prohibido"
  >("permitido");
  const [intento, setIntento] = useState(0);
  const [tipoCruce, setTipoCruce] = useState<"edad" | "sexo">("edad");

  useEffect(() => {
    const controller = new AbortController();

    async function cargar() {
      setCargando(true);
      setError("");
      setDatos(null);
      setEstadoAcceso("permitido");

      try {
        const respuesta = await fetch(
          `${API_URL}/admin/estadisticas`,
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (controller.signal.aborted) return;

        if (respuesta.status === 401) {
          setEstadoAcceso("sin-sesion");
          setError(
            "Tu sesión no está disponible o expiró. Inicia sesión nuevamente.",
          );
          return;
        }

        if (respuesta.status === 403) {
          setEstadoAcceso("prohibido");
          setError(
            "Esta sección está disponible únicamente para administradores.",
          );
          return;
        }

        if (!respuesta.ok) {
          throw new Error("No se pudieron consultar las estadísticas.");
        }

        const resultado: Estadisticas = await respuesta.json();

        if (!controller.signal.aborted) {
          setDatos(resultado);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            "No pudimos cargar las estadísticas. Comprueba la conexión e intenta nuevamente.",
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
  }, [intento]);

  function actualizar() {
    setDatos(null);
    setCargando(true);
    setIntento((actual) => actual + 1);
  }

  const filasCruce = datos
    ? tipoCruce === "edad"
      ? datos.cruces.tradicionPorEdad.map((fila) => ({
          clave: fila.clave,
          etiqueta: fila.etiqueta,
          total: fila.total,
          valores: fila.edades,
        }))
      : datos.cruces.tradicionPorSexo.map((fila) => ({
          clave: fila.clave,
          etiqueta: fila.etiqueta,
          total: fila.total,
          valores: fila.sexos,
        }))
    : [];

  const columnasCruce = filasCruce[0]?.valores ?? [];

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

       <AccesoUsuario className={styles.enlaceBoton} />
      </header>

      <main className={styles.contenedor}>
        <div className={styles.tituloFila}>
          <div>
            <p className={styles.etiqueta}>ADMINISTRACIÓN</p>
            <h1>Estadísticas de la comunidad</h1>
            <p className={styles.descripcion}>
              Contenido, intereses y participación en la plataforma.
            </p>
          </div>

          <button
            type="button"
            className={styles.boton}
            onClick={actualizar}
            disabled={cargando}
          >
            {cargando ? "Consultando..." : "Actualizar datos"}
          </button>
        </div>

        {cargando && (
          <p className={styles.mensaje} role="status">
            Cargando estadísticas...
          </p>
        )}

        {error && (
          <div className={styles.error}>
            <p role="alert">{error}</p>

            {estadoAcceso === "sin-sesion" ? (
              <Link href="/login" className={styles.enlaceBoton}>
                Iniciar sesión
              </Link>
            ) : estadoAcceso === "prohibido" ? (
              <Link href="/panel" className={styles.enlaceBoton}>
                Volver a Mi cuenta
              </Link>
            ) : (
              <button
                type="button"
                className={styles.boton}
                onClick={actualizar}
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        {!cargando && datos && (
          <>
          <ExportarEstadisticas datos={datos} />
            <p className={styles.actualizacion} role="status">
              Datos consultados el{" "}
              <time dateTime={datos.generadoEn}>
                {new Date(datos.generadoEn).toLocaleString("es-MX", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "America/Mexico_City",
                })}
              </time>{" "}
              · Hora de Ciudad de México.
            </p>

            <aside className={styles.aviso}>
              <strong>Cómo interpretar estos resultados</strong>
              <p>{datos.alcance.advertencia}</p>
              <p>{datos.alcance.personas}</p>
              <p>
                Las cuentas administradoras no integran la muestra.
                Los porcentajes incluyen la opción “Sin responder”.
              </p>
            </aside>

            <section
              className={styles.seccion}
              aria-labelledby="titulo-contenido"
            >
              <div className={styles.tituloSeccion}>
                <p className={styles.etiqueta}>PUBLICACIONES</p>
                <h2 id="titulo-contenido">Contenido de la plataforma</h2>
                <p className={styles.descripcion}>
                  Estos conteos incluyen todos los artículos.
                </p>
              </div>

              <div className={styles.indicadores}>
                <TarjetaDato
                  titulo="Artículos totales"
                  valor={datos.contenido.totalArticulos}
                  detalle="Todos los estados"
                />

                {datos.contenido.porEstado.map((estado) => (
                  <TarjetaDato
                    key={estado.clave}
                    titulo={estado.etiqueta}
                    valor={estado.cantidad}
                    detalle={
                      estado.clave === "PUBLICADO"
                        ? "Disponibles al público"
                        : estado.clave === "BORRADOR"
                          ? "Pendientes de publicación"
                          : "Fuera de la consulta pública"
                    }
                  />
                ))}
              </div>

              <div className={styles.tarjeta}>
                <h3>Artículos por categoría</h3>
                <div
                  className={styles.tablaContenedor}
                  role="region"
                  aria-label="Artículos por categoría"
                  tabIndex={0}
                >
                  <table className={styles.tabla}>
                    <caption>Distribución del contenido por estado</caption>
                    <thead>
                      <tr>
                        <th scope="col">Categoría</th>
                        <th scope="col">Publicados</th>
                        <th scope="col">Borradores</th>
                        <th scope="col">Archivados</th>
                        <th scope="col">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {datos.contenido.porCategoria.map((categoria) => (
                        <tr key={categoria.clave}>
                          <th scope="row">{categoria.etiqueta}</th>
                          <td>{numero(categoria.publicados)}</td>
                          <td>{numero(categoria.borradores)}</td>
                          <td>{numero(categoria.archivados)}</td>
                          <td>{numero(categoria.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section
              className={styles.seccion}
              aria-labelledby="titulo-comunidad"
            >
              <div className={styles.tituloSeccion}>
                <p className={styles.etiqueta}>MUESTRA VOLUNTARIA</p>
                <h2 id="titulo-comunidad">Nuestra comunidad</h2>
              </div>

              {datos.comunidad.totalParticipantes === 0 && (
                <p className={styles.aviso}>
                  Todavía no hay cuentas que cumplan los criterios
                  para integrar la muestra. Los valores en cero
                  no indican un error.
                </p>
              )}

              <div className={styles.indicadores}>
                <TarjetaDato
                  titulo="Participantes de la muestra"
                  valor={datos.comunidad.totalParticipantes}
                  detalle="Con autorización vigente"
                />
                <TarjetaDato
                  titulo="Correos verificados"
                  valor={datos.comunidad.correosVerificados}
                  detalle={`${numero(
                    datos.comunidad.porcentajeCorreosVerificados,
                  )}% de la muestra`}
                />
                <TarjetaDato
                  titulo="Personas que comentaron"
                  valor={datos.participacion.usuariosQueComentaron}
                  detalle={`${numero(
                    datos.participacion.porcentajeUsuariosQueComentaron,
                  )}% de la muestra`}
                />
                <TarjetaDato
                  titulo="Comentarios contabilizados"
                  valor={datos.participacion.totalComentarios}
                  detalle="Visibles en artículos publicados"
                />
              </div>

              <div className={styles.graficas}>
                <GraficaBarras
                  titulo="Rangos de edad"
                  descripcion="Rangos declarados por las personas de la muestra."
                  datos={datos.comunidad.porEdad}
                />
                <GraficaBarras
                  titulo="Sexo"
                  descripcion="Distribución de las respuestas del perfil."
                  datos={datos.comunidad.porSexo}
                />
                <GraficaBarras
                  titulo="Tradición favorita"
                  descripcion="Interés declarado; no representa práctica de la actividad."
                  datos={datos.comunidad.porTradicion}
                />
                <GraficaBarras
                  titulo="Mes de registro"
                  descripcion={datos.alcance.registrosPorMes}
                  datos={datos.comunidad.registrosPorMes.map((mes) => ({
                    clave: mes.mes,
                    etiqueta: nombreMes(mes.mes),
                    cantidad: mes.cantidad,
                  }))}
                />
              </div>
            </section>

            <section
              className={styles.seccion}
              aria-labelledby="titulo-cruces"
            >
              <div className={styles.tituloSeccion}>
                <p className={styles.etiqueta}>EDADES E INTERESES</p>
                <h2 id="titulo-cruces">¿Quiénes prefieren cada tradición?</h2>
                <p className={styles.descripcion}>
                  Cada celda muestra el número de personas. Una
                  preferencia no demuestra asistencia ni práctica.
                </p>
              </div>

              <div className={styles.tarjeta}>
                <div className={styles.selector}>
                  <label htmlFor="tipo-cruce">Comparar tradición con</label>
                  <select
                    id="tipo-cruce"
                    value={tipoCruce}
                    onChange={(event) =>
                      setTipoCruce(
                        event.target.value === "sexo" ? "sexo" : "edad",
                      )
                    }
                  >
                    <option value="edad">Rango de edad</option>
                    <option value="sexo">Sexo</option>
                  </select>
                </div>

                <div
                  className={styles.tablaContenedor}
                  role="region"
                  aria-label="Cruce de tradición favorita"
                  tabIndex={0}
                >
                  <table className={styles.tabla}>
                    <caption>
                      Tradición favorita por{" "}
                      {tipoCruce === "edad" ? "rango de edad" : "sexo"}
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Tradición favorita</th>
                        {columnasCruce.map((columna) => (
                          <th key={columna.clave} scope="col">
                            {columna.etiqueta}
                          </th>
                        ))}
                        <th scope="col">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filasCruce.map((fila) => (
                        <tr key={fila.clave}>
                          <th scope="row">{fila.etiqueta}</th>
                          {columnasCruce.map((columna) => {
                            const cantidad =
                              fila.valores.find(
                                (valor) => valor.clave === columna.clave,
                              )?.cantidad ?? 0;

                            return (
                              <td key={columna.clave}>
                                <span
                                  className={
                                    cantidad > 0
                                      ? styles.celdaActiva
                                      : styles.celdaCero
                                  }
                                >
                                  {numero(cantidad)}
                                </span>
                              </td>
                            );
                          })}
                          <td>{numero(fila.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section
              className={styles.seccion}
              aria-labelledby="titulo-participacion"
            >
              <div className={styles.tituloSeccion}>
                <p className={styles.etiqueta}>CONVERSACIÓN</p>
                <h2 id="titulo-participacion">Participación en artículos</h2>
                <p className={styles.descripcion}>
                  {datos.alcance.comentarios}
                </p>
              </div>

              <div className={styles.graficas}>
                <GraficaBarras
                  titulo="Comentarios por categoría"
                  descripcion="Categoría del artículo donde se publicó el comentario."
                  datos={datos.participacion.comentariosPorCategoria}
                />

                <section className={styles.tarjeta}>
                  <h3>Los 5 artículos más comentados</h3>
                  <p className={styles.descripcion}>
                    Según los comentarios contabilizados en esta muestra.
                  </p>

                  {datos.participacion.articulosMasComentados.length === 0 ? (
                    <p className={styles.sinDatos}>
                      Todavía no hay comentarios que cumplan los criterios.
                    </p>
                  ) : (
                    <ol className={styles.clasificacion}>
                      {datos.participacion.articulosMasComentados.map(
                        (articulo) => (
                          <li key={articulo.slug}>
                            <Link
                              href={`/articulos/${encodeURIComponent(
                                articulo.slug,
                              )}`}
                            >
                              {articulo.titulo}
                            </Link>
                            <span>
                              {numero(articulo.comentarios)}{" "}
                              {articulo.comentarios === 1
                                ? "comentario"
                                : "comentarios"}
                            </span>
                          </li>
                        ),
                      )}
                    </ol>
                  )}
                </section>
              </div>
            </section>

            <aside className={styles.notaFinal}>
              <p>
                La muestra se recalcula al actualizar. Si una persona
                retira su autorización o deja de cumplir los criterios,
                los conteos pueden disminuir.
              </p>
              <p>
                Los meses muestran cuándo se crearon las cuentas de la
                muestra actual; no son un histórico fijo de autorizaciones.
              </p>
              <p>
                Versión del aviso utilizada: {datos.versionAviso}.
              </p>
            </aside>
          </>
        )}
      </main>

      <footer className={styles.pie}>
        Tradiciones Unidas por México · Panel de administración
      </footer>
    </div>
  );
}