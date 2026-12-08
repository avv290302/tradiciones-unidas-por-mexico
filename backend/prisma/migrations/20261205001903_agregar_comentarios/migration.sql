-- CreateEnum
CREATE TYPE "EstadoComentario" AS ENUM ('VISIBLE', 'OCULTO');

-- CreateTable
CREATE TABLE "comentarios" (
    "id" UUID NOT NULL,
    "contenido" VARCHAR(2000) NOT NULL,
    "estado" "EstadoComentario" NOT NULL DEFAULT 'VISIBLE',
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,
    "usuario_id" UUID NOT NULL,
    "articulo_id" UUID NOT NULL,

    CONSTRAINT "comentarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "comentarios_usuario_id_idx" ON "comentarios"("usuario_id");

-- CreateIndex
CREATE INDEX "comentarios_articulo_id_estado_creado_en_idx" ON "comentarios"("articulo_id", "estado", "creado_en");

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_articulo_id_fkey" FOREIGN KEY ("articulo_id") REFERENCES "articulos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
