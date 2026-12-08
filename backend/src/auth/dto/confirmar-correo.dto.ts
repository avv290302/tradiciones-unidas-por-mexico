import { IsString, Matches } from 'class-validator';

export class ConfirmarCorreoDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'El enlace de verificación no es válido.',
  })
  token!: string;
}