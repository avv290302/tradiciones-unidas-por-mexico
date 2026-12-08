-- CreateTable
CREATE TABLE "verificaciones_correo" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "correo" VARCHAR(254) NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expira_en" TIMESTAMPTZ(3) NOT NULL,
    "utilizado_en" TIMESTAMPTZ(3),
    "ultimo_envio_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "verificaciones_correo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "verificaciones_correo_usuario_id_key" ON "verificaciones_correo"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "verificaciones_correo_token_hash_key" ON "verificaciones_correo"("token_hash");

-- CreateIndex
CREATE INDEX "verificaciones_correo_expira_en_idx" ON "verificaciones_correo"("expira_en");

-- AddForeignKey
ALTER TABLE "verificaciones_correo" ADD CONSTRAINT "verificaciones_correo_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
