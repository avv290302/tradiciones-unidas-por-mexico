-- CreateEnum
CREATE TYPE "FinalidadPrivacidad" AS ENUM ('AVISO_PRIVACIDAD', 'ESTADISTICAS');

-- CreateTable
CREATE TABLE "registros_privacidad" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "finalidad" "FinalidadPrivacidad" NOT NULL,
    "aceptado" BOOLEAN NOT NULL,
    "version_aviso" VARCHAR(40) NOT NULL,
    "registrado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registros_privacidad_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "registros_privacidad_usuario_id_finalidad_registrado_en_idx" ON "registros_privacidad"("usuario_id", "finalidad", "registrado_en");

-- AddForeignKey
ALTER TABLE "registros_privacidad" ADD CONSTRAINT "registros_privacidad_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
