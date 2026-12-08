import { Transform } from 'class-transformer';
import {
  IsDefined,
  IsEmail,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { PerfilDto } from './perfil.dto.js';

export class RegistroDto extends PerfilDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(2, 120)
  nombre!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsEmail()
  @MaxLength(254)
  correo!: string;

  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;

    const telefono = value.trim();

    return /^[0-9]{10}$/.test(telefono)
      ? `+52${telefono}`
      : telefono;
  })
  @IsDefined({
    message: 'El teléfono es obligatorio.',
  })
  @IsString()
  @Matches(/^\+52[0-9]{10}$/, {
    message:
      'Escribe un teléfono de México de 10 dígitos, sin extensiones.',
  })
  telefono!: string;

  @IsString()
  @Length(12, 128)
  contrasena!: string;
}