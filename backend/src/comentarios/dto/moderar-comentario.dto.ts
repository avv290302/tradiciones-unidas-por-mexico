import { IsDefined, IsEnum } from 'class-validator';
import { EstadoComentario } from '../../generated/prisma/client.js';

export class ModerarComentarioDto {
  @IsDefined()
  @IsEnum(EstadoComentario, {
    message: 'El estado debe ser VISIBLE u OCULTO.',
  })
  estado!: EstadoComentario;
}