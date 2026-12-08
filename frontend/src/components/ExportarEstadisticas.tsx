"use client";

import { useRef, useState } from "react";
import type { Estadisticas } from "@/app/admin/estadisticas/page";
import styles from "./ExportarEstadisticas.module.css";

type Props = {
  datos: Estadisticas;
};

type Fila = {
  seccion: string;
  categoria: string;
  grupo: string;
  cantidad: number;
  porcentaje: number | null;
};

function construirFilas(datos: Estadisticas): Fila[] {
  const filas: Fila[] = [];

  function agregar(
    seccion: string,
    categoria: string,
    grupo: string,
    cantidad: number,
    porcentaje: number | null = null,
  ) {
    filas.push({
      seccion,
      categoria,
      grupo,
      cantidad,
      porcentaje,
    });
  }

  agregar(
    "Resumen",
    "Contenido",
    "Artículos totales",
    datos.contenido.totalArticulos,
  );

  agregar(
    "Resumen",
    "Comunidad",
    "Participantes de la muestra",
    datos.comunidad.totalParticipantes,
  );

  agregar(
    "Resumen",
    "Comunidad",
    "Correos verificados",
    datos.comunidad.correosVerificados,
    datos.comunidad.porcentajeCorreosVerificados,
  );

  agregar(
    "Resumen",
    "Participación",
    "Personas que comentaron",
    datos.participacion.usuariosQueComentaron,
    datos.participacion.porcentajeUsuariosQueComentaron,
  );

  agregar(
    "Resumen",
    "Participación",
    "Comentarios contabilizados",
    datos.participacion.totalComentarios,
  );

  for (const estado of datos.contenido.porEstado) {
    agregar(
      "Artículos por estado",
      "Todos los artículos",
      estado.etiqueta,
      estado.cantidad,
    );
  }

  for (const categoria of datos.contenido.porCategoria) {
    agregar(
      "Artículos por categoría",
      categoria.etiqueta,
      "Publicados",
      categoria.publicados,
    );
    agregar(
      "Artículos por categoría",
      categoria.etiqueta,
      "Borradores",
      categoria.borradores,
    );
    agregar(
      "Artículos por categoría",
      categoria.etiqueta,
      "Archivados",
      categoria.archivados,
    );
    agregar(
      "Artículos por categoría",
      categoria.etiqueta,
      "Total",
      categoria.total,
    );
  }

  const distribuciones = [
    {
      seccion: "Rangos de edad",
      datos: datos.comunidad.porEdad,
    },
    {
      seccion: "Sexo",
      datos: datos.comunidad.porSexo,
    },
    {
      seccion: "Tradición favorita",
      datos: datos.comunidad.porTradicion,
    },
  ];

  for (const distribucion of distribuciones) {
    for (const grupo of distribucion.datos) {
      agregar(
        distribucion.seccion,
        "Muestra actual",
        grupo.etiqueta,
        grupo.cantidad,
        grupo.porcentaje ?? null,
      );
    }
  }

  for (const mes of datos.comunidad.registrosPorMes) {
    agregar(
      "Mes de registro",
      "Muestra actual",
      mes.mes,
      mes.cantidad,
    );
  }

  for (const tradicion of datos.cruces.tradicionPorEdad) {
    for (const edad of tradicion.edades) {
      agregar(
        "Tradición por edad",
        tradicion.etiqueta,
        edad.etiqueta,
        edad.cantidad,
        edad.porcentaje ?? null,
      );
    }
  }

  for (const tradicion of datos.cruces.tradicionPorSexo) {
    for (const sexo of tradicion.sexos) {
      agregar(
        "Tradición por sexo",
        tradicion.etiqueta,
        sexo.etiqueta,
        sexo.cantidad,
        sexo.porcentaje ?? null,
      );
    }
  }

  for (const categoria of datos.participacion.comentariosPorCategoria) {
    agregar(
      "Comentarios por categoría",
      "Comentarios contabilizados",
      categoria.etiqueta,
      categoria.cantidad,
    );
  }

  for (const articulo of datos.participacion.articulosMasComentados) {
    agregar(
      "Artículos más comentados",
      "Comentarios contabilizados",
      articulo.titulo,
      articulo.comentarios,
    );
  }

  return filas;
}

function construirMetadatos(
  datos: Estadisticas,
  exportadoEn: string,
): Array<[string, string]> {
  return [
    ["Fecha de consulta (UTC)", datos.generadoEn],
    ["Fecha de exportación (UTC)", exportadoEn],
    ["Zona horaria del panel", datos.alcance.zonaHoraria],
    ["Versión del aviso", datos.versionAviso],
    [
      "Tamaño de la muestra",
      String(datos.comunidad.totalParticipantes),
    ],
    ["Personas incluidas", datos.alcance.personas],
    ["Comentarios incluidos", datos.alcance.comentarios],
    ["Registros por mes", datos.alcance.registrosPorMes],
    ["Interpretación", datos.alcance.advertencia],
    [
      "Porcentajes",
      "Expresados de 0 a 100. Las distribuciones incluyen Sin responder. En los cruces, el porcentaje corresponde al total de cada tradición.",
    ],
    [
      "Conteos",
      "Las secciones son distintas vistas de los mismos datos; no deben sumarse entre sí.",
    ],
    [
      "Actualización",
      "La muestra refleja la consulta indicada y puede cambiar cuando se actualizan perfiles o autorizaciones.",
    ],
    [
      "Artículos más comentados",
      datos.participacion.articulosMasComentados.length === 0
        ? "No hay artículos con comentarios que cumplan los criterios."
        : "Se incluyen hasta cinco artículos, según los comentarios contabilizados.",
    ],
  ];
}

function nombreArchivo(datos: Estadisticas) {
  const fecha = datos.generadoEn
    .replace(/:/g, "-")
    .replace(/\.\d{3}Z$/, "Z");

  return `estadisticas-tradiciones-${fecha}`;
}

function escaparCSV(valor: string | number) {
  let texto = String(valor);

  // Evita que Excel interprete textos como fórmulas.
  if (
    typeof valor === "string" &&
    (/^\s*[=+\-@]/.test(texto) || /^[\t\r\n]/.test(texto))
  ) {
    texto = `'${texto}`;
  }

  return `"${texto.replace(/"/g, '""')}"`;
}

function descargarCSV(
  datos: Estadisticas,
  filas: Fila[],
  metadatos: Array<[string, string]>,
) {
  const registros: Array<Array<string | number>> = [
    [
      "tipo",
      "seccion",
      "categoria",
      "grupo",
      "cantidad",
      "porcentaje",
      "detalle",
    ],
  ];

  for (const [nombre, valor] of metadatos) {
    registros.push([
      "metadato",
      "Información del reporte",
      "",
      nombre,
      "",
      "",
      valor,
    ]);
  }

  for (const fila of filas) {
    registros.push([
      "dato",
      fila.seccion,
      fila.categoria,
      fila.grupo,
      fila.cantidad,
      fila.porcentaje ?? "",
      "",
    ]);
  }

  const contenido = registros
    .map((fila) => fila.map(escaparCSV).join(","))
    .join("\r\n");

  // BOM UTF-8 para conservar correctamente los acentos en Excel.
  const archivo = new Blob(["\uFEFF", contenido], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = `${nombreArchivo(datos)}.csv`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function cargarLogotipo(): Promise<string | null> {
  try {
    const imagen = new Image();
    imagen.src = "/logo-tradiciones.webp";
    await imagen.decode();

    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;

    const contexto = canvas.getContext("2d");
    if (!contexto) return null;

    contexto.fillStyle = "#0b0b09";
    contexto.fillRect(0, 0, 256, 256);

    const escala = Math.min(
      240 / imagen.naturalWidth,
      240 / imagen.naturalHeight,
    );

    const ancho = imagen.naturalWidth * escala;
    const alto = imagen.naturalHeight * escala;

    contexto.drawImage(
      imagen,
      (256 - ancho) / 2,
      (256 - alto) / 2,
      ancho,
      alto,
    );

    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

async function descargarPDF(
  datos: Estadisticas,
  filas: Fila[],
  metadatos: Array<[string, string]>,
) {
  const [{ jsPDF }, { autoTable }, logotipo] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    cargarLogotipo(),
  ]);

  const documento = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  documento.setProperties({
    title: "Estadísticas de Tradiciones Unidas por México",
    subject: "Reporte de contenido, intereses y participación",
    author: "Tradiciones Unidas por México",
    creator: "Panel de administración",
  });

  let posicionY = 44;

  function dibujarTabla(
    titulo: string,
    columnas: string[],
    cuerpo: Array<Array<string | number>>,
  ) {
    if (posicionY > 245) {
      documento.addPage();
      posicionY = 44;
    }

    autoTable(documento, {
      startY: posicionY,
      margin: {
        top: 44,
        bottom: 20,
        left: 14,
        right: 14,
      },
      head: [
        [
          {
            content: titulo,
            colSpan: columnas.length,
            styles: {
              fillColor: [30, 28, 20],
              textColor: [244, 235, 186],
              fontSize: 11,
            },
          },
        ],
        columnas,
      ],
      body: cuerpo,
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak",
        textColor: [40, 40, 35],
        lineColor: [220, 217, 205],
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: [226, 191, 96],
        textColor: [25, 24, 18],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [249, 247, 239],
      },
      rowPageBreak: "avoid",
      showHead: "everyPage",
      didDrawPage: (informacion) => {
        posicionY = (informacion.cursor?.y ?? 44) + 10;
      },
    });
  }

  dibujarTabla(
    "Información y criterios del reporte",
    ["Concepto", "Descripción"],
    metadatos,
  );

  const secciones = Array.from(
    new Set(filas.map((fila) => fila.seccion)),
  );

  const formato = new Intl.NumberFormat("es-MX", {
    maximumFractionDigits: 1,
  });

  for (const seccion of secciones) {
    const cuerpo = filas
      .filter((fila) => fila.seccion === seccion)
      .map((fila) => [
        fila.categoria,
        fila.grupo,
        formato.format(fila.cantidad),
        fila.porcentaje === null
          ? "—"
          : `${formato.format(fila.porcentaje)}%`,
      ]);

    dibujarTabla(
      seccion,
      ["Categoría", "Grupo / indicador", "Cantidad", "Porcentaje"],
      cuerpo,
    );
  }

  const totalPaginas = documento.getNumberOfPages();

  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    documento.setPage(pagina);

    documento.setFillColor(11, 11, 9);
    documento.rect(0, 0, 210, 35, "F");

    if (logotipo) {
      documento.addImage(
        logotipo,
        "PNG",
        14,
        5,
        25,
        25,
        "logo-tradiciones",
      );
    }

    const inicioTexto = logotipo ? 44 : 14;

    documento.setFont("helvetica", "bold");
    documento.setFontSize(14);
    documento.setTextColor(226, 191, 96);
    documento.text(
      "Tradiciones Unidas por México",
      inicioTexto,
      14,
    );

    documento.setFont("helvetica", "normal");
    documento.setFontSize(9);
    documento.setTextColor(244, 235, 186);
    documento.text(
      "Reporte estadístico · Panel de administración",
      inicioTexto,
      22,
    );

    documento.setDrawColor(226, 191, 96);
    documento.setLineWidth(0.5);
    documento.line(14, 36, 196, 36);

    documento.setDrawColor(215, 210, 190);
    documento.setLineWidth(0.2);
    documento.line(14, 280, 196, 280);

    documento.setFontSize(8);
    documento.setTextColor(90, 90, 80);
    documento.text("Muestra voluntaria · Datos agregados", 14, 286);
    documento.text(
      `Página ${pagina} de ${totalPaginas}`,
      196,
      286,
      { align: "right" },
    );
  }

  documento.save(`${nombreArchivo(datos)}.pdf`);

  return logotipo !== null;
}

export default function ExportarEstadisticas({ datos }: Props) {
  const [exportando, setExportando] = useState<"pdf" | "csv" | null>(
    null,
  );
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const bloqueo = useRef(false);

  async function exportar(formato: "pdf" | "csv") {
    if (bloqueo.current) return;

    bloqueo.current = true;
    setExportando(formato);
    setMensaje("");
    setError("");

    // Esta referencia corresponde a la consulta visible
    // cuando se pulsó el botón.
    const consulta = datos;

    try {
      const filas = construirFilas(consulta);
      const metadatos = construirMetadatos(
        consulta,
        new Date().toISOString(),
      );

      if (formato === "csv") {
        descargarCSV(consulta, filas, metadatos);
        setMensaje("Se inició la descarga del CSV.");
      } else {
        const incluyeLogo = await descargarPDF(
          consulta,
          filas,
          metadatos,
        );

        setMensaje(
          incluyeLogo
            ? "Se inició la descarga del PDF."
            : "Se inició la descarga del PDF sin logotipo porque no se pudo cargar la imagen.",
        );
      }
    } catch {
      setError(
        "No pudimos generar el archivo. Intenta nuevamente.",
      );
    } finally {
      bloqueo.current = false;
      setExportando(null);
    }
  }

  return (
    <section
      className={styles.exportacion}
      aria-label="Exportar estadísticas"
      aria-busy={exportando !== null}
    >
      <div>
        <h2>Descargar reporte</h2>
        <p>
          Exporta los datos de esta consulta, incluidos ambos cruces:
          tradición por edad y por sexo.
        </p>
      </div>

      <div className={styles.botones}>
        <button
          type="button"
          onClick={() => void exportar("pdf")}
          disabled={exportando !== null}
          className={styles.botonPrincipal}
        >
          {exportando === "pdf" ? "Generando PDF..." : "Descargar PDF"}
        </button>

        <button
          type="button"
          onClick={() => void exportar("csv")}
          disabled={exportando !== null}
          className={styles.botonSecundario}
        >
          {exportando === "csv" ? "Generando CSV..." : "Descargar CSV"}
        </button>
      </div>

      {mensaje && (
        <p className={styles.mensaje} role="status">
          {mensaje}
        </p>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}