import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Términos y condiciones" };

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones" updated="11 de diciembre de 2026">
      <h2>1. Qué es Mercado Trabajo</h2>
      <p>
        Mercado Trabajo es un directorio que conecta a personas que necesitan un servicio con profesionales de oficios. No somos parte de la relación
        entre cliente y profesional: no prestamos los servicios, no fijamos precios, no cobramos los trabajos ni garantizamos su resultado.
      </p>
      <h2>2. Cuentas</h2>
      <p>Para publicar un perfil, dejar reseñas, guardar favoritos o pedir presupuestos tenés que ingresar con tu cuenta de Google. Sos responsable de la actividad que hagas con tu cuenta.</p>
      <h2>3. Perfiles profesionales</h2>
      <ul>
        <li>Cada usuario puede tener un solo perfil, con datos verdaderos y actualizados.</li>
        <li>Solo podés subir imágenes propias o que tengas derecho a usar. Los certificados tienen que ser auténticos.</li>
        <li>Si cargás referencias, declarás que esas personas te dieron su consentimiento para publicar su nombre y teléfono.</li>
        <li>La insignia «Certificado verificado» indica que un administrador revisó la documentación cargada. No es una habilitación oficial ni reemplaza la matrícula que exija cada jurisdicción.</li>
      </ul>
      <h2>4. Reseñas</h2>
      <ul>
        <li>Solo pueden opinar quienes contactaron al profesional desde la plataforma. Se permite una reseña por persona y por perfil.</li>
        <li>Las reseñas tienen que contar experiencias reales. Están prohibidas las reseñas falsas, compradas, ofensivas o con datos personales de terceros.</li>
        <li>Podemos ocultar o borrar reseñas que no cumplan estas reglas, por ejemplo tras una denuncia.</li>
      </ul>
      <h2>5. Pedidos de presupuesto</h2>
      <p>Los pedidos se muestran a los profesionales del oficio que trabajan en la zona. Tu teléfono no se publica: vos decidís a quién contactar.</p>
      <h2>6. Perfiles destacados</h2>
      <p>Algunos perfiles pueden aparecer como «Destacado» en los primeros lugares del listado. Siempre se muestran identificados como tales.</p>
      <h2>7. Conductas prohibidas</h2>
      <p>No está permitido usar el sitio para enviar spam, suplantar a otra persona, recolectar datos de otros usuarios o publicar contenido ilegal.</p>
      <h2>8. Baja</h2>
      <p>
        Podés eliminar tu perfil o tu cuenta en cualquier momento desde <Link href="/cuenta">Mi cuenta</Link>. Podemos suspender cuentas que
        incumplan estos términos.
      </p>
      <h2>9. Responsabilidad</h2>
      <p>
        El acuerdo, el precio y la ejecución de cada trabajo son responsabilidad exclusiva del cliente y del profesional. Te recomendamos pedir
        presupuesto por escrito y verificar la matrícula cuando la actividad la exija (por ejemplo, electricistas y gasistas).
      </p>
      <h2>10. Ley aplicable</h2>
      <p>
        Rigen las leyes de la República Argentina, incluida la Ley 24.240 de Defensa del Consumidor cuando corresponda. Consultas:{" "}
        <i>[email de contacto]</i>.
      </p>
    </LegalPage>
  );
}
