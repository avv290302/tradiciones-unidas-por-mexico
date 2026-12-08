import { Transform } from 'class-transformer';
import {
  IsDefined,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class ActualizarDatosDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsDefined()
  @IsString()
  @Length(2, 120, {
    message: 'El nombre debe tener entre 2 y 120 caracteres.',
  })
  nombre!: string;

  @Transform(({ value }: { value: unknown }) => {
    if (typeof value !== 'string') return value;

    const telefono = value.trim();

    return /^[0-9]{10}$/.test(telefono)
      ? `+52${telefono}`
      : telefono;
  })
  @IsDefined()
  @IsString()
  @Matches(/^\+52[0-9]{10}$/, {
    message: 'Escribe un teléfono de México con 10 dígitos.',
  })
  telefono!: string;
}