-- CreateEnum
CREATE TYPE "RangoEdad" AS ENUM ('DE_18_A_24', 'DE_25_A_34', 'DE_35_A_44', 'DE_45_A_54', 'DE_55_A_64', 'DE_65_O_MAS');

-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('HOMBRE', 'MUJER');

-- CreateEnum
CREATE TYPE "TradicionFavorita" AS ENUM ('GALLICULTURA', 'TAUROMAQUIA', 'CHARRERIA', 'CARRERAS_DE_CABALLOS');

-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "mayoria_edad_declarada_en" TIMESTAMPTZ(3),
ADD COLUMN     "rango_edad" "RangoEdad",
ADD COLUMN     "sexo" "Sexo",
ADD COLUMN     "tradicion_favorita" "TradicionFavorita";
