import { Transform } from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsString,
  IsUrl,
  Length,
  MaxLength,
  Validate,
  ValidateIf,
} from 'class-validator';
import {
  CategoriaArticulo,
  EstadoArticulo,
} from '../../generated/prisma/client.js';
import { VideoYoutubeValidator } from '../validadores/video-youtube.validator.js';

export class EditarArticuloDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(5, 180)
  titulo!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(10, 500)
  resumen!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(20, 50000)
  contenido!: string;

  @IsDefined()
  @IsEnum(CategoriaArticulo)
  categoria!: CategoriaArticulo;

  @IsDefined()
  @IsEnum(EstadoArticulo)
  estado!: EstadoArticulo;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_objeto, value: unknown) => value !== null)
  @IsDefined()
  @IsString()
  @MaxLength(2048)
  @IsUrl({
    protocols: ['https'],
    require_protocol: true,
    require_valid_protocol: true,
  })
  imagenUrl!: string | null;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf(
    (_objeto, value: unknown) =>
      value !== undefined && value !== null,
  )
  @IsString()
  @MaxLength(2048)
  @Validate(VideoYoutubeValidator)
  videoUrl?: string | null;
}