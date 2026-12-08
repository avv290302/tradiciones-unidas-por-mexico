-- CreateEnum
CREATE TYPE "CategoriaArticulo" AS ENUM ('GALLICULTURA', 'TAUROMAQUIA', 'CHARRERIA', 'CARRERAS_DE_CABALLOS', 'GENERAL');

-- CreateEnum
CREATE TYPE "EstadoArticulo" AS ENUM ('BORRADOR', 'PUBLICADO', 'ARCHIVADO');

-- CreateTable
CREATE TABLE "articulos" (
    "id" UUID NOT NULL,
    "titulo" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "resumen" VARCHAR(500) NOT NULL,
    "contenido" TEXT NOT NULL,
    "categoria" "CategoriaArticulo" NOT NULL DEFAULT 'GENERAL',
    "estado" "EstadoArticulo" NOT NULL DEFAULT 'BORRADOR',
    "imagen_url" VARCHAR(2048),
    "publicado_en" TIMESTAMPTZ(3),
    "creado_en" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMPTZ(3) NOT NULL,
    "autor_id" UUID NOT NULL,

    CONSTRAINT "articulos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "articulos_slug_key" ON "articulos"("slug");

-- CreateIndex
CREATE INDEX "articulos_autor_id_idx" ON "articulos"("autor_id");

-- CreateIndex
CREATE INDEX "articulos_estado_publicado_en_idx" ON "articulos"("estado", "publicado_en");

-- CreateIndex
CREATE INDEX "articulos_categoria_estado_publicado_en_idx" ON "articulos"("categoria", "estado", "publicado_en");

-- AddForeignKey
ALTER TABLE "articulos" ADD CONSTRAINT "articulos_autor_id_fkey" FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
