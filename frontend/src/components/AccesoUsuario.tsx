"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type EstadoSesion = "cargando" | "autenticado" | "visitante" | "error";

type UsuarioSesion = {
  nombre: string;
  rol: string;
};

type Props = {
  className?: string;
};

export default function AccesoUsuario({ className }: Props) {
  const [estado, setEstado] = useState<EstadoSesion>("cargando");
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);

  useEffect(() => {
    let activo = true;
    let consultaActual: AbortController | undefined;

    async function consultarSesion() {
      consultaActual?.abort();

      const controller = new AbortController();
      consultaActual = controller;

      try {
        const respuesta = await fetch(`${API_URL}/auth/me`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!activo || controller.signal.aborted) return;

        if (respuesta.ok) {
          const datos: { usuario: UsuarioSesion } =
            await respuesta.json();

          if (!activo || controller.signal.aborted) return;

          setUsuario(datos.usuario);
          setEstado("autenticado");
        } else {
          setUsuario(null);
          setEstado(
            respuesta.status === 401 ? "visitante" : "error",
          );
        }
      } catch {
        if (activo && !controller.signal.aborted) {
          setUsuario(null);
          setEstado("error");
        }
      }
    }

    function alVolverALaPagina() {
      if (document.visibilityState === "visible") {
        void consultarSesion();
      }
    }

    void consultarSesion();

    window.addEventListener("focus", alVolverALaPagina);
    window.addEventListener("cuenta-actualizada", alVolverALaPagina);
    document.addEventListener("visibilitychange", alVolverALaPagina);

    return () => {
      window.removeEventListener(
  "cuenta-actualizada",
  alVolverALaPagina,
);
      activo = false;
      consultaActual?.abort();
      window.removeEventListener("focus", alVolverALaPagina);
      document.removeEventListener(
        "visibilitychange",
        alVolverALaPagina,
      );
    };
  }, []);

  if (estado === "cargando") {
    return (
      <span className={className} role="status">
        Consultando...
      </span>
    );
  }

  if (estado === "autenticado" && usuario) {
    const primerNombre =
      usuario.nombre.trim().split(/\s+/)[0] || "Mi perfil";

    const etiqueta =
      usuario.rol === "ADMIN"
        ? `ADMIN ${primerNombre}`
        : primerNombre;

    return (
      <Link
        href="/panel"
        className={className}
        title={usuario.nombre}
        aria-label={`${etiqueta}: abrir mi perfil`}
        style={{ minWidth: 0, maxWidth: "100%" }}
      >
        <span
          style={{
            display: "block",
            maxWidth: "22ch",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {etiqueta}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/login"
      className={className}
      title={
        estado === "error"
          ? "No pudimos comprobar tu sesión. Puedes intentar acceder."
          : undefined
      }
    >
      {estado === "error" ? "Acceder a mi cuenta" : "Iniciar sesión"}
    </Link>
  );
}