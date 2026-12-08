import {
  Equals,
  IsBoolean,
  IsDefined,
  IsString,
  Length,
} from 'class-validator';

export class EliminarCuentaDto {
  @IsDefined()
  @IsString()
  @Length(12, 128)
  contrasena!: string;

  @IsDefined()
  @IsBoolean()
  @Equals(true, {
    message: 'Debes confirmar que deseas eliminar tu cuenta.',
  })
  confirmar!: boolean;
}