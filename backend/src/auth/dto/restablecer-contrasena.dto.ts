import {
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class RestablecerContrasenaDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'El enlace de recuperación no es válido.',
  })
  token!: string;

  @IsString()
  @Length(12, 128, {
    message: 'La contraseña debe tener entre 12 y 128 caracteres.',
  })
  contrasena!: string;
}