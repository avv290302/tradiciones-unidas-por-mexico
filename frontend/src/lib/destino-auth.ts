export function obtenerDestinoAuth(valor: string | null): string {
  if (!valor || valor.length > 300) {
    return "/panel";
  }

  // Solo aceptamos artículos con los slugs generados por nuestro backend.
  // No permitimos direcciones externas ni rutas de inicio de sesión.
  const rutaArticulo = /^\/articulos\/[a-z0-9-]+(?:#comentarios)?$/;

  return rutaArticulo.test(valor) ? valor : "/panel";
}

export function crearEnlaceAuth(
  pagina: "/login" | "/registro",
  destino: string,
): string {
  const destinoSeguro = obtenerDestinoAuth(destino);

  if (destinoSeguro === "/panel") {
    return pagina;
  }

  return `${pagina}?next=${encodeURIComponent(destinoSeguro)}`;
}