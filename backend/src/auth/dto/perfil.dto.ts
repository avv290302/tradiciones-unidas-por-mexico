import {
  Equals,
  IsBoolean,
  IsDefined,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  RangoEdad,
  Sexo,
  TradicionFavorita,
} from '../../generated/prisma/client.js';
import { VERSION_AVISO_PRIVACIDAD } from '../privacidad.constants.js';

export class PerfilDto {
  @IsOptional()
  @IsEnum(RangoEdad, {
    message: 'Selecciona un rango de edad válido.',
  })
  rangoEdad: RangoEdad | null = null;

  @IsOptional()
  @IsEnum(Sexo, {
    message: 'Selecciona Hombre o Mujer, o deja el campo sin responder.',
  })
  sexo: Sexo | null = null;

  @IsOptional()
  @IsEnum(TradicionFavorita, {
    message: 'Selecciona una tradición válida.',
  })
  tradicionFavorita: TradicionFavorita | null = null;

  @IsDefined()
  @IsBoolean()
  @Equals(true, {
    message: 'Debes declarar que tienes 18 años o más.',
  })
  declaraMayorEdad!: boolean;

  @IsDefined()
  @IsBoolean()
  @Equals(true, {
    message: 'Debes revisar y aceptar el aviso de privacidad.',
  })
  aceptaAvisoPrivacidad!: boolean;

  @IsDefined()
  @IsBoolean({
    message: 'La autorización para estadísticas debe ser true o false.',
  })
  aceptaEstadisticas!: boolean;

  @IsDefined()
  @IsString()
  @Equals(VERSION_AVISO_PRIVACIDAD, {
    message:
      'La versión del aviso cambió. Actualiza la página y revisa el aviso.',
  })
  versionAviso!: string;
}