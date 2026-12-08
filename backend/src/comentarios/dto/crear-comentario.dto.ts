import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class CrearComentarioDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 2000, {
    message: 'El comentario debe tener entre 2 y 2000 caracteres.',
  })
  contenido!: string;
}