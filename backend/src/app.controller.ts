import { Controller, Get, Header } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  getHello(): string {
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>API | Tradiciones Unidas por México</title>
  <style>
    :root {
      color-scheme: dark;
      font-family: Arial, Helvetica, sans-serif;
      background: #090909;
      color: #f5f0df;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      min-height: 100vh;
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 28px 18px;
      background:
        radial-gradient(
          ellipse at top,
          rgba(224, 190, 93, 0.12),
          transparent 65%
        ),
        #090909;
    }

    main {
      width: 100%;
      max-width: 640px;
      padding: clamp(28px, 6vw, 56px);
      text-align: center;
      background: linear-gradient(145deg, #1b1912, #11110f);
      border: 1px solid rgba(224, 190, 93, 0.3);
      border-radius: 28px;
      box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
    }

    .marca {
      margin: 0 0 36px;
      color: #e3c365;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 2.5px;
      line-height: 1.8;
    }

    .icono {
      width: 80px;
      height: 80px;
      margin: 0 auto 28px;
      display: grid;
      place-items: center;
      color: #e3c365;
      background: rgba(227, 195, 101, 0.09);
      border: 1px solid rgba(227, 195, 101, 0.4);
      border-radius: 50%;
    }

    .estado {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 20px;
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(227, 195, 101, 0.08);
      color: #e3c365;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 1px;
    }

    .estado::before {
      content: "";
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }

    h1 {
      margin: 0 0 18px;
      font-size: clamp(28px, 5vw, 42px);
      line-height: 1.15;
      letter-spacing: -1px;
      text-wrap: balance;
    }

    .descripcion {
      max-width: 420px;
      margin: 0 auto;
      color: #c0baa8;
      font-size: 16px;
      line-height: 1.7;
    }

    .boton {
      display: inline-block;
      margin-top: 32px;
      padding: 15px 26px;
      border-radius: 12px;
      background: #e3c365;
      color: #17140b;
      font-weight: 700;
      text-decoration: none;
      transition: background 150ms ease;
    }

    .boton:hover {
      background: #f0d68a;
    }

    .boton:focus-visible {
      outline: 3px solid #fff;
      outline-offset: 5px;
    }

    footer {
      margin-top: 36px;
      padding-top: 24px;
      border-top: 1px solid rgba(227, 195, 101, 0.15);
      color: #aaa38e;
      font-size: 12px;
      line-height: 1.8;
    }
  </style>
</head>
<body>
  <main aria-labelledby="titulo">
    <p class="marca">TRADICIONES UNIDAS POR MÉXICO</p>

    <div class="icono" aria-hidden="true">
      <svg
        width="38"
        height="38"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M5 12l4 4L19 6"></path>
      </svg>
    </div>

    <div class="estado">API EN LÍNEA</div>

    <h1 id="titulo">Conexión con la API exitosa</h1>

    <p class="descripcion">
      El servidor recibió tu solicitud y respondió correctamente.
    </p>

    <a
      class="boton"
      href="https://tradiciones-unidas-por-mexico.com/"
    >
      Ir a la plataforma →
    </a>

    <footer>
      Desde Zacatecas, unidos por nuestras tradiciones.
    </footer>
  </main>
</body>
</html>`;
  }
}