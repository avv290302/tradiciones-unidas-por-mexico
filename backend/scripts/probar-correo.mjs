import "dotenv/config";
import nodemailer from "nodemailer";

const variablesRequeridas = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASSWORD",
  "MAIL_FROM",
  "MAIL_TEST_TO",
];

const faltantes = variablesRequeridas.filter(
  (nombre) => !process.env[nombre],
);

if (faltantes.length > 0) {
  console.error(
    `Faltan variables en backend/.env: ${faltantes.join(", ")}`,
  );
  process.exit(1);
}

const puerto = Number(process.env.SMTP_PORT);

if (puerto !== 465) {
  console.error("Esta prueba está configurada para el puerto 465.");
  process.exit(1);
}

const transporte = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: puerto,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000,
  logger: false,
  debug: false,
});

try {
  await transporte.verify();

  console.log("Conexión y autenticación con IONOS correctas.");

  const resultado = await transporte.sendMail({
    from: {
      name: "Tradiciones Unidas por México",
      address: process.env.MAIL_FROM,
    },
    to: process.env.MAIL_TEST_TO,
    subject: "Prueba de correo — Tradiciones Unidas por México",
    text: [
      "¡Hola!",
      "",
      "Este mensaje fue enviado desde el proyecto",
      "Tradiciones Unidas por México.",
      "",
      "La conexión de envío con IONOS está funcionando.",
      "Este mensaje es una prueba; todavía no verifica una cuenta.",
      "",
      "Desde Zacatecas, unidos por las tradiciones de México.",
    ].join("\n"),
  });

  if (resultado.accepted.length === 0) {
    throw new Error("El servidor no aceptó ningún destinatario.");
  }

  console.log(
    "IONOS aceptó el mensaje. Revisa tu bandeja de entrada y spam.",
  );
} catch (error) {
  // Mostramos únicamente códigos, sin credenciales ni mensajes completos.
  console.error("No se pudo completar la prueba de correo.");

  if (error && typeof error === "object") {
    if ("code" in error) {
      console.error("Código:", error.code);
    }

    if ("responseCode" in error) {
      console.error("Respuesta SMTP:", error.responseCode);
    }
  }

  process.exitCode = 1;
} finally {
  transporte.close();
}
