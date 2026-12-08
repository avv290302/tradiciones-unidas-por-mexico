"use client";

import styles from "@/app/login/login.module.css";

export const VERSION_AVISO = "2026-12-06.v2";

export type DatosPerfil = {
  rangoEdad: string;
  sexo: string;
  tradicionFavorita: string;
  declaraMayorEdad: boolean;
  aceptaAvisoPrivacidad: boolean;
  aceptaEstadisticas: boolean;
};

export const PERFIL_VACIO: DatosPerfil = {
  rangoEdad: "",
  sexo: "",
  tradicionFavorita: "",
  declaraMayorEdad: false,
  aceptaAvisoPrivacidad: false,
  aceptaEstadisticas: false,
};

export function prepararPerfil(datos: DatosPerfil) {
  return {
    rangoEdad: datos.rangoEdad || null,
    sexo: datos.sexo || null,
    tradicionFavorita: datos.tradicionFavorita || null,
    declaraMayorEdad: datos.declaraMayorEdad,
    aceptaAvisoPrivacidad: datos.aceptaAvisoPrivacidad,
    aceptaEstadisticas: datos.aceptaEstadisticas,
    versionAviso: VERSION_AVISO,
  };
}

type Props = {
  valor: DatosPerfil;
  onChange: (valor: DatosPerfil) => void;
  disabled?: boolean;
};

export default function CamposPerfil({
  valor,
  onChange,
  disabled = false,
}: Props) {
  function cambiar<K extends keyof DatosPerfil>(
    campo: K,
    contenido: DatosPerfil[K],
  ) {
    onChange({
      ...valor,
      [campo]: contenido,
    });
  }

  return (
    <>
      <p className={styles.descripcion}>
        Puedes dejar sin responder el rango de edad, el sexo y la
        tradición favorita. Estos datos no aparecen en tus comentarios.
      </p>

      <div className={styles.campo}>
        <label htmlFor="rangoEdad">Rango de edad — opcional</label>

        <select
          id="rangoEdad"
          name="rangoEdad"
          value={valor.rangoEdad}
          onChange={(event) =>
            cambiar("rangoEdad", event.target.value)
          }
          disabled={disabled}
        >
          <option value="">Sin responder</option>
          <option value="DE_18_A_24">18 a 24 años</option>
          <option value="DE_25_A_34">25 a 34 años</option>
          <option value="DE_35_A_44">35 a 44 años</option>
          <option value="DE_45_A_54">45 a 54 años</option>
          <option value="DE_55_A_64">55 a 64 años</option>
          <option value="DE_65_O_MAS">65 años o más</option>
        </select>
      </div>

      <div className={styles.campo}>
        <label htmlFor="sexo">Sexo — opcional</label>

        <select
          id="sexo"
          name="sexo"
          value={valor.sexo}
          onChange={(event) => cambiar("sexo", event.target.value)}
          disabled={disabled}
        >
          <option value="">Sin responder</option>
          <option value="HOMBRE">Hombre</option>
          <option value="MUJER">Mujer</option>
        </select>
      </div>

      <div className={styles.campo}>
        <label htmlFor="tradicionFavorita">
          Tradición favorita — opcional
        </label>

        <select
          id="tradicionFavorita"
          name="tradicionFavorita"
          value={valor.tradicionFavorita}
          onChange={(event) =>
            cambiar("tradicionFavorita", event.target.value)
          }
          disabled={disabled}
          aria-describedby="ayuda-tradicion"
        >
          <option value="">Sin responder</option>
          <option value="GALLICULTURA">Gallicultura</option>
          <option value="TAUROMAQUIA">Tauromaquia</option>
          <option value="CHARRERIA">Charrería</option>
          <option value="CARRERAS_DE_CABALLOS">
            Carreras de caballos
          </option>
        </select>

        <small id="ayuda-tradicion">
          Indica cuál te interesa más. No significa que la practiques.
        </small>
      </div>

      <div className={styles.opcionPrivacidad}>
        <input
          id="declaraMayorEdad"
          type="checkbox"
          checked={valor.declaraMayorEdad}
          onChange={(event) =>
            cambiar("declaraMayorEdad", event.target.checked)
          }
          required
          disabled={disabled}
        />

        <label htmlFor="declaraMayorEdad">
          Declaro que tengo 18 años o más.
        </label>
      </div>

      <div className={styles.opcionPrivacidad}>
        <input
          id="aceptaAvisoPrivacidad"
          type="checkbox"
          checked={valor.aceptaAvisoPrivacidad}
          onChange={(event) =>
            cambiar("aceptaAvisoPrivacidad", event.target.checked)
          }
          required
          disabled={disabled}
        />

        <label htmlFor="aceptaAvisoPrivacidad">
          He leído y acepto el{" "}
          <a
            href="/privacidad"
            target="_blank"
            rel="noopener noreferrer"
          >
            aviso del prototipo académico
          </a>{" "}
          (se abre en otra pestaña).
        </label>
      </div>

      <div className={styles.opcionPrivacidad}>
        <input
          id="aceptaEstadisticas"
          type="checkbox"
          checked={valor.aceptaEstadisticas}
          onChange={(event) =>
            cambiar("aceptaEstadisticas", event.target.checked)
          }
          disabled={disabled}
        />

        <label htmlFor="aceptaEstadisticas">
          Autorizo el uso de los datos de mi cuenta, mi participación
          y los datos opcionales que proporcione para elaborar
          estadísticas agregadas de edades, sexo e intereses,
          conforme al aviso. Esta autorización es voluntaria y
          puedo cambiarla desde Mi cuenta.
        </label>
      </div>
    </>
  );
}