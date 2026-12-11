import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" updated="11 de diciembre de 2026">
      <p>
        Esta política explica qué datos personales tratamos y cómo, según la Ley 25.326 de Protección de los Datos Personales y su reglamentación.
        Responsable de la base de datos: <i>[razón social, CUIT y domicilio]</i>.
      </p>
      <h2>Qué datos recolectamos</h2>
      <ul>
        <li>De tu cuenta de Google: nombre, email y foto.</li>
        <li>Si publicás un perfil: nombre, teléfono, oficios, zona, descripción, datos del servicio, fotos y certificados.</li>
        <li>Referencias: nombre y teléfono de terceros que el profesional declara haber informado y que dieron su consentimiento.</li>
        <li>Reseñas, respuestas, denuncias, favoritos y pedidos de presupuesto que hagas.</li>
        <li>Estadísticas de uso: visitas a perfiles y clics en «Contactar por WhatsApp», asociadas a tu cuenta si ingresaste.</li>
      </ul>
      <h2>Para qué los usamos</h2>
      <ul>
        <li>Mostrar los perfiles y las reseñas, y permitir el contacto por WhatsApp.</li>
        <li>Verificar que solo opine quien contactó al profesional.</li>
        <li>Darle estadísticas a cada profesional sobre su perfil (en números totales, sin identificar a quién lo visitó).</li>
        <li>Mandarte avisos por email, que podés desactivar en <Link href="/cuenta">Mi cuenta</Link>.</li>
        <li>Prevenir el spam y el fraude.</li>
      </ul>
      <h2>Qué se publica</h2>
      <p>
        Del perfil profesional se publican todos los datos salvo el teléfono, que se usa solo para abrir WhatsApp. Los teléfonos de las referencias
        se muestran únicamente a usuarios que ingresaron. De las reseñas se publica tu nombre.
      </p>
      <h2>Con quién los compartimos</h2>
      <p>
        Con proveedores que nos prestan servicios: Google (inicio de sesión), Supabase (base de datos y archivos), Vercel (alojamiento) y Resend
        (emails). Algunos guardan los datos fuera de Argentina. No vendemos tus datos.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Podés acceder a tus datos, rectificarlos o pedir que los borremos. Desde <Link href="/cuenta">Mi cuenta</Link> podés descargarlos y
        eliminar tu cuenta. El acceso es gratuito en intervalos no menores a seis meses, salvo que acredites un interés legítimo (art. 14, Ley
        25.326).
      </p>
      <p className="text-[.9rem]">
        LA AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender
        las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de
        protección de datos personales.
      </p>
      <h2>Cookies</h2>
      <p>Usamos solo una cookie de sesión, necesaria para mantenerte ingresado. No usamos cookies de publicidad.</p>
      <h2>Contacto</h2>
      <p>
        Para ejercer tus derechos o hacer consultas: <i>[email de contacto]</i>.
      </p>
    </LegalPage>
  );
}
