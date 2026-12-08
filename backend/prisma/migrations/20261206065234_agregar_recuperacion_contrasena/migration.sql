-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "version_sesion" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "recuperaciones_contrasena" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "correo" VARCHAR(254) NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expira_en" TIMESTAMPTZ(3) NOT NULL,
    "utilizado_en" TIMESTAMPTZ(3),
    "ultimo_envio_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "recuperaciones_contrasena_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "recuperaciones_contrasena_usuario_id_key" ON "recuperaciones_contrasena"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "recuperaciones_contrasena_token_hash_key" ON "recuperaciones_contrasena"("token_hash");

-- CreateIndex
CREATE INDEX "recuperaciones_contrasena_expira_en_idx" ON "recuperaciones_contrasena"("expira_en");

-- AddForeignKey
ALTER TABLE "recuperaciones_contrasena" ADD CONSTRAINT "recuperaciones_contrasena_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
