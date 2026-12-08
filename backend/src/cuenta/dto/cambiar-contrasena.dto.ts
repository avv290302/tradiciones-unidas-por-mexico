import {
  IsDefined,
  IsString,
  Length,
} from 'class-validator';

export class CambiarContrasenaDto {
  @IsDefined()
  @IsString()
  @Length(1, 128, {
    message: 'Introduce tu contraseña actual.',
  })
  contrasenaActual!: string;

  @IsDefined()
  @IsString()
  @Length(12, 128, {
    message:
      'La nueva contraseña debe tener entre 12 y 128 caracteres.',
  })
  contrasenaNueva!: string;
}