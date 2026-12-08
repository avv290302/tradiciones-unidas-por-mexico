import Link from "next/link";
import styles from "../login/login.module.css";

const VERSION_AVISO = "2026-12-06.v2";
const CORREO_CONTACTO =
  "contacto@tradiciones-unidas-por-mexico.com";

export default function PrivacidadPage() {
  return (
    <main className={styles.pagina}>
      <article
        className={styles.tarjeta}
        aria-labelledby="titulo-privacidad"
      >
        <Link href="/" className={styles.volver}>
          ← Volver al inicio
        </Link>

        <p className={styles.marca}>
          TRADICIONES UNIDAS POR MÉXICO
        </p>

        <h1 id="titulo-privacidad" className={styles.titulo}>
          Aviso de privacidad
        </h1>

        <p className={styles.descripcion}>
          Borrador académico · Versión {VERSION_AVISO}
          <br />
          Actualizado el 6 de diciembre de 2026.
        </p>

        <div className={styles.avisoTexto}>
          <p className={styles.advertencia}>
            Prototipo en desarrollo. Utiliza un nombre de prueba,
            un correo propio al que tengas acceso y una contraseña
            exclusiva. No introduzcas datos de otras personas.
            Los mensajes de verificación y recuperación se envían
            realmente al correo proporcionado.
          </p>

          <h2>Responsable del proyecto</h2>

          <p>
            Comunidad de Tradiciones Unidas por México.
            Proyecto impulsado desde Zacatecas, México.
          </p>

          <p>
            La identificación formal y el domicilio del responsable
            del tratamiento deberán completarse antes de abrir el
            registro al público.
          </p>

          <p>
            Contacto:{" "}
            <a
              href={`mailto:${CORREO_CONTACTO}`}
              style={{ overflowWrap: "anywhere" }}
            >
              {CORREO_CONTACTO}
            </a>
            .
          </p>

          <h2>Información de la cuenta</h2>

          <p>
            El registro solicita nombre, correo electrónico, teléfono
            de México y contraseña. El teléfono es obligatorio para
            las cuentas nuevas; algunas cuentas anteriores pueden no
            tenerlo registrado.
          </p>

          <p>
            La contraseña se almacena mediante un hash y no como
            texto legible. También se conservan las fechas de la
            cuenta, su rol, su estado, la verificación del correo y
            los registros necesarios para controlar las sesiones.
          </p>

          <h2>Declaración de mayoría de edad</h2>

          <p>
            Para crear una cuenta o guardar el perfil de intereses
            se solicita declarar que se tienen 18 años o más.
            Se registra la fecha de esa declaración.
          </p>

          <p>
            Esta declaración es proporcionada por la persona usuaria.
            No constituye una verificación documental de edad.
            No solicitamos fecha de nacimiento ni identificación
            oficial en este formulario.
          </p>

          <h2>Perfil e intereses opcionales</h2>

          <p>
            Puedes indicar tu rango de edad, sexo —Hombre o Mujer—
            y tradición favorita. Estos campos son opcionales y
            puedes dejarlos sin responder.
          </p>

          <p>
            La tradición favorita expresa un interés y no acredita
            que practiques esa actividad. El rango de edad es
            declarado por ti y no se actualiza automáticamente con
            el paso del tiempo.
          </p>

          <p>
            Estos datos se conservan en tu perfil y no se muestran
            en los comentarios públicos. Puedes modificarlos o
            borrarlos seleccionando “Sin responder” y guardando
            los cambios desde Mi perfil.
          </p>

          <h2>Para qué se utiliza la información</h2>

          <p>
            Para crear y administrar la cuenta, comprobar las
            credenciales, mantener la sesión, controlar el acceso
            a las funciones y gestionar la participación en los
            comentarios.
          </p>

          <p>
            El correo se utiliza para enviar enlaces de verificación
            y recuperación de contraseña. También permite responder
            solicitudes que envíes al contacto del proyecto.
          </p>

          <p>
            El nombre identifica tu perfil y puede aparecer junto
            a tus comentarios. Los datos opcionales se utilizan
            para las estadísticas descritas en este aviso únicamente
            cuando existe la autorización correspondiente.
          </p>

          <h2>Teléfono</h2>

          <p>
            El teléfono se conserva como dato adicional del registro
            en formato de México, con prefijo +52. Actualmente no se
            utiliza para enviar SMS, realizar llamadas ni recuperar
            la cuenta.
          </p>

          <p>
            Su titularidad no se verifica y no se muestra públicamente.
            Puedes actualizarlo desde Mi perfil.
          </p>

          <p>
            Antes de la operación pública deberá revisarse la
            necesidad de exigir este dato y precisarse su finalidad.
          </p>

          <h2>Verificación y recuperación</h2>

          <p>
            Para publicar comentarios necesitas iniciar sesión y
            verificar tu correo electrónico.
          </p>

          <p>
            Los enlaces de verificación y recuperación tienen una
            vigencia de 30 minutos y son de un solo uso. La base de
            datos conserva un hash del token del enlace.
          </p>

          <p>
            Restablecer la contraseña invalida las sesiones anteriores,
            pero no sustituye la verificación del correo.
          </p>

          <h2>Comentarios públicos</h2>

          <p>
            Los comentarios visibles pueden mostrar tu nombre,
            contenido y fecha de publicación. La administración puede
            ocultar comentarios mediante las herramientas de moderación.
          </p>

          <p>
            Al modificar tu nombre, las nuevas consultas de tus
            comentarios mostrarán el nombre actualizado.
          </p>

          <p>
            Tu correo, teléfono y datos opcionales del perfil no forman
            parte de esa información pública. Evita incluir datos
            personales propios o de otras personas en los comentarios.
          </p>

          <h2>Estadísticas opcionales</h2>

          <p>
            Puedes autorizar por separado el uso de los datos de tu
            cuenta, participación y perfil opcional para elaborar
            estadísticas agregadas sobre edades, sexo e intereses
            por tradición.
          </p>

          <p>
            Rechazar esta autorización no impide crear una cuenta.
            Proporcionar datos opcionales tampoco equivale por sí
            solo a autorizar su uso estadístico.
          </p>

          <p>
            El panel estadístico está disponible para administradores.
            La muestra de personas incluye cuentas de usuarios
            registrados activas, con declaración de mayoría de edad
            y cuya decisión estadística más reciente sea una
            autorización aceptada para la versión vigente del aviso.
            Las cuentas administradoras no integran esa muestra.
          </p>

          <p>
            El panel muestra distribuciones por rango de edad, sexo
            y tradición favorita, cruces entre estos datos, meses de
            creación de las cuentas de la muestra y participación
            mediante comentarios visibles en artículos publicados.
          </p>

          <p>
            Los resultados no incluyen nombres, correos, teléfonos
            ni identificadores de usuarios. Describen una muestra
            voluntaria y no se presentan como una representación
            de toda la comunidad o de la población.
          </p>

          <p>
            Los conteos de artículos por categoría y estado describen
            el contenido de la plataforma y se calculan por separado
            de la muestra de personas.
          </p>

          <h2>Reportes estadísticos</h2>

          <p>
            Los administradores pueden descargar reportes en PDF y
            CSV con los datos agregados de la consulta que estén
            visualizando. Los reportes incluyen la fecha, el tamaño
            de la muestra y los criterios de cálculo.
          </p>

          <p>
            Estos archivos no incluyen nombres, correos ni teléfonos
            de los participantes. Los títulos de los artículos
            pueden aparecer en la clasificación de publicaciones
            más comentadas.
          </p>

          <p>
            Un reporte descargado conserva los resultados de esa
            consulta. No se modifica automáticamente cuando después
            cambias tus datos, retiras tu autorización o eliminas
            tu cuenta.
          </p>

          <h2>Cambiar tus decisiones</h2>

          <p>
            Desde Mi perfil puedes modificar tus intereses y cambiar
            la autorización para estadísticas. Desmarca la casilla
            correspondiente y pulsa Guardar perfil para retirar
            esa autorización.
          </p>

          <p>
            Se conserva un historial de las decisiones con su fecha
            y versión del aviso mientras la cuenta permanezca
            registrada. La consulta estadística comprueba la decisión
            más reciente y que corresponda al aviso vigente.
          </p>

          <p>
            Retirar la autorización excluye tus datos de las nuevas
            consultas estadísticas. Un panel que ya esté abierto
            deberá actualizarse para reflejar el cambio. Los reportes
            previamente descargados no se borran ni actualizan
            automáticamente.
          </p>

          <p>
            Una autorización anterior no se considera automáticamente
            una autorización para nuevas finalidades.
          </p>

          <h2>Editar los datos de tu cuenta</h2>

          <p>
            Desde la sección Editar mis datos de Mi perfil puedes
            actualizar tu nombre y teléfono. El teléfono debe cumplir
            el formato de México.
          </p>

          <p>
            Esta función no permite cambiar tu rol, modificar cuentas
            ajenas ni sustituir el correo electrónico. El rango de
            edad, sexo y tradición favorita se editan en la sección
            de perfil y preferencias.
          </p>

          <h2>Eliminar tu cuenta</h2>

          <p>
            Puedes iniciar la eliminación desde Mi perfil mediante
            el botón Eliminar mi cuenta. El sistema muestra una
            confirmación y solicita tu contraseña actual.
          </p>

          <p>
            Si confirmas y la operación se completa, se eliminan de
            la base de datos activa tu cuenta, tus comentarios, tus
            registros de privacidad y los registros asociados de
            verificación de correo y recuperación de contraseña.
            Las sesiones de esa cuenta dejan de permitir el acceso.
          </p>

          <p>
            La eliminación no puede deshacerse desde la plataforma.
            Tampoco elimina correos ya entregados, reportes descargados
            anteriormente ni posibles copias de seguridad.
          </p>

          <p>
            Si tu cuenta tiene artículos a su nombre, primero debe
            resolverse la autoría de esas publicaciones. El último
            administrador activo tampoco puede eliminar su cuenta
            mediante esta función.
          </p>

          <p>
            Cuando una restricción impida completar la eliminación,
            puedes comunicarte al correo de contacto para revisar
            el caso.
          </p>

          <h2>Sesión y datos técnicos</h2>

          <p>
            El navegador utiliza una cookie de autenticación para
            mantener la sesión. El servidor comprueba los permisos
            necesarios para acceder a las funciones restringidas.
          </p>

          <p>
            Las solicitudes de recuperación de contraseña utilizan
            temporalmente la dirección IP para limitar intentos.
            Los intentos de eliminación de cuenta también tienen
            un límite temporal asociado a la cuenta.
          </p>

          <p>
            Durante el desarrollo pueden existir registros técnicos
            para diagnosticar errores. Sus condiciones de conservación
            deberán definirse antes de la apertura pública.
          </p>

          <h2>Servicios externos</h2>

          <p>
            El envío de correo utiliza el servicio de IONOS, que
            procesa la dirección destinataria y el contenido del
            mensaje para su entrega.
          </p>

          <p>
            Las imágenes externas y los videos incrustados pueden
            generar conexiones con sus proveedores. Al utilizar
            contenido de YouTube también intervienen las condiciones
            y prácticas de privacidad de ese servicio.
          </p>

          <h2>Participación y entrega de información</h2>

          <p>
            Crear una cuenta, elegir una tradición o autorizar
            estadísticas no significa apoyar una petición ni
            autorizar que tus datos identificables se entreguen
            a autoridades. Esas acciones requerirían información
            y decisiones específicas.
          </p>

          <h2>Solicitudes sobre datos personales</h2>

          <p>
            Además de las herramientas disponibles en Mi perfil,
            puedes escribir al correo de contacto para solicitar
            información sobre tus datos, su rectificación,
            cancelación u oposición, o comunicar cambios en tus
            autorizaciones.
          </p>

          <p>
            Indica el correo de tu cuenta y describe la solicitud.
            No envíes contraseñas ni enlaces de recuperación.
            Puede ser necesario comprobar que la cuenta te pertenece.
          </p>

          <p>
            Enviar un correo de contacto no elimina automáticamente
            la cuenta. La eliminación desde Mi perfil requiere
            completar la confirmación y la validación de contraseña.
          </p>

          <p>
            Los procedimientos formales y los plazos de atención
            deberán completarse antes de la apertura pública.
          </p>

          <h2>Conservación</h2>

          <p>
            Los datos se conservan en la base de datos del prototipo
            mientras la cuenta permanezca registrada. Existe una
            opción de eliminación iniciada por la persona usuaria
            desde Mi perfil, con las restricciones descritas en
            este documento.
          </p>

          <p>
            No existe una eliminación automática general de cuentas
            por inactividad. La expiración de un enlace impide
            utilizarlo, pero no significa que su registro se elimine
            inmediatamente.
          </p>

          <p>
            Los plazos de conservación y el tratamiento de posibles
            copias de seguridad, registros técnicos y reportes
            descargados deberán definirse antes de la apertura pública.
          </p>

          <h2>Cambios y alcance del borrador</h2>

          <p>
            Las modificaciones de finalidades o de las condiciones
            de autorización se identificarán mediante una nueva
            versión del aviso. Actualizar este documento no reescribe
            las decisiones históricas guardadas ni otorga nuevas
            autorizaciones por parte de las personas usuarias.
          </p>

          <p>
            Este documento describe el funcionamiento del prototipo
            y no es el aviso definitivo para su operación pública.
            Antes de esa apertura deberán completarse los datos del
            responsable, las finalidades pendientes, los procedimientos,
            los plazos de conservación y la revisión de los servicios
            utilizados.
          </p>
        </div>

        <Link href="/panel" className={styles.volver}>
          Ir a Mi perfil →
        </Link>

        <p>
          <Link href="/registro" className={styles.volver}>
            Ir al registro de prueba →
          </Link>
        </p>
      </article>
    </main>
  );
}