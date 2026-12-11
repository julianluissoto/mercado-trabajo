/**
 * Seed con los perfiles de ejemplo del boceto (docs/boceto.html).
 * Idempotente: borra y recrea solo los usuarios de prueba (@example.com) y sus datos.
 * Correr con: npm run db:seed
 */
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, MediaType } from "../src/generated/prisma/client";
import { normalizePhone } from "../src/lib/phone";
import { ratingScore } from "../src/lib/ranking";

config({ path: [".env.local", ".env"], quiet: true }); // el que exista (como Next.js)

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) throw new Error("Falta DIRECT_URL / DATABASE_URL en .env (o .env.local)");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const SEED_DOMAIN = "example.com";
const emailFor = (name: string) =>
  `${name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, ".")
    .replace(/^\.|\.$/g, "")}@${SEED_DOMAIN}`;

// ---------- Georef: zona del boceto → localidad oficial ----------
const GEOREF = "https://apis.datos.gob.ar/georef/api";
type GeoLoc = {
  id: string;
  nombre: string;
  categoria: string;
  provincia: { id: string; nombre: string };
  departamento: { nombre: string };
  centroide: { lat: number; lon: number };
};

/** "Córdoba Capital" en el boceto es la ciudad de Córdoba en Georef. */
const ZONE_TO_GEOREF: Record<string, string> = { "Córdoba Capital": "Córdoba" };

async function ubicacion(zone: string) {
  const nombre = ZONE_TO_GEOREF[zone] ?? zone;
  const res = await fetch(
    `${GEOREF}/localidades?provincia=14&nombre=${encodeURIComponent(nombre)}&exacto=true&campos=completo&max=10`,
  );
  if (!res.ok) throw new Error(`Georef ${res.status} buscando ${nombre}`);
  const { localidades } = (await res.json()) as { localidades: GeoLoc[] };
  // Igual que src/lib/georef.ts: preferimos la que no es "Entidad"
  const l = localidades.find((x) => x.categoria !== "Entidad") ?? localidades[0];
  if (!l) throw new Error(`Georef no encontró la localidad "${nombre}"`);
  return {
    provinciaId: l.provincia.id,
    provinciaNombre: l.provincia.nombre,
    localidadId: l.id,
    localidadNombre: l.nombre,
    departamento: l.departamento.nombre,
    lat: l.centroide.lat,
    lon: l.centroide.lon,
  };
}

// ---------- Imagen placeholder (igual que el boceto) ----------
function placeholderImg(text: string, hue: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='260'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},45%,78%)'/><stop offset='1' stop-color='hsl(${hue + 30},45%,62%)'/></linearGradient></defs><rect width='400' height='260' fill='url(#g)'/><text x='50%' y='52%' font-family='system-ui,sans-serif' font-size='22' font-weight='700' fill='rgba(0,0,0,.55)' text-anchor='middle'>${text}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

// ---------- Datos del boceto ----------
type SeedProfile = {
  name: string;
  trade: string;
  zone: string;
  phone: string;
  description: string;
  verified: boolean;
  media: { type: MediaType; caption: string; img: [string, number] }[];
  refs: { name: string; phone: string }[];
  reviews: { by: string; stars: number; text: string; date: string }[];
};

const PROFILES: SeedProfile[] = [
  {
    name: "Martín Gómez", trade: "electricista", zone: "Córdoba Capital", phone: "+54 351 555-1234", verified: true,
    description: "Electricista matriculado con 12 años de experiencia. Instalaciones domiciliarias, tableros, puesta a tierra y certificados.",
    media: [
      { type: MediaType.CERTIFICADO, caption: "Matrícula profesional", img: ["📜 Matrícula", 150] },
      { type: MediaType.OBRA, caption: "Tablero nuevo en casa de familia", img: ["⚡ Tablero", 40] },
    ],
    refs: [{ name: "Laura Pérez", phone: "+54 351 555-9876" }, { name: "Ferretería El Tornillo", phone: "+54 351 555-1111" }],
    reviews: [
      { by: "Carolina R.", stars: 5, text: "Puntual y prolijo. Me dejó todo funcionando y explicó cada cosa.", date: "2026-11-20" },
      { by: "Diego M.", stars: 4, text: "Buen trabajo, un poco más caro de lo que esperaba.", date: "2026-10-02" },
    ],
  },
  {
    name: "Rosa Fernández", trade: "masajista", zone: "Villa Carlos Paz", phone: "+54 3541 55-4321", verified: true,
    description: "Masajes descontracturantes y deportivos. Atención a domicilio o en consultorio.",
    media: [{ type: MediaType.CERTIFICADO, caption: "Diploma en masoterapia", img: ["🎓 Diploma", 280] }],
    refs: [{ name: "Gimnasio Fuerza", phone: "+54 3541 55-2222" }],
    reviews: [
      { by: "Sofía L.", stars: 5, text: "Excelente, volví a los pocos días.", date: "2026-11-28" },
      { by: "Pablo T.", stars: 5, text: "Muy profesional.", date: "2026-11-10" },
      { by: "Ana G.", stars: 4, text: "Muy bueno, el horario fue complicado de coordinar.", date: "2026-09-15" },
    ],
  },
  {
    name: "Javier Sosa", trade: "gasista", zone: "Villa Allende", phone: "+54 351 555-7788", verified: true,
    description: "Gasista matriculado. Instalaciones, pruebas de hermeticidad, conexión de artefactos y planos para habilitación.",
    media: [
      { type: MediaType.CERTIFICADO, caption: "Matrícula de gasista", img: ["📜 Matrícula gas", 20] },
      { type: MediaType.OBRA, caption: "Instalación de calefactor tiro balanceado", img: ["🔥 Calefactor", 0] },
    ],
    refs: [{ name: "Constructora Sierras", phone: "+54 351 555-3333" }],
    reviews: [{ by: "Hernán V.", stars: 5, text: "Resolvió una pérdida que nadie encontraba.", date: "2026-11-05" }],
  },
  {
    name: "Lucas Herrera", trade: "aire", zone: "Córdoba Capital", phone: "+54 351 555-4455", verified: false,
    description: "Instalación, carga de gas y service de equipos split e inverter. Trabajo con garantía.",
    media: [{ type: MediaType.OBRA, caption: "Instalación split 3000 frigorías", img: ["❄️ Split", 200] }],
    refs: [{ name: "Marta Quiroga", phone: "+54 351 555-6666" }],
    reviews: [
      { by: "Gustavo P.", stars: 4, text: "Rápido y limpio.", date: "2026-12-01" },
      { by: "Valeria N.", stars: 3, text: "Buen trabajo pero llegó tarde.", date: "2026-11-12" },
    ],
  },
  {
    name: "Ricardo Paz", trade: "plomero", zone: "Río Ceballos", phone: "+54 3543 55-8899", verified: false,
    description: "Destapaciones, pérdidas, instalación de termotanques y griferías. Urgencias.",
    media: [{ type: MediaType.OBRA, caption: "Cambio de cañerías de baño", img: ["🚰 Baño", 190] }],
    refs: [],
    reviews: [],
  },
  {
    name: "Nicolás Ruiz", trade: "carpintero", zone: "Mendiolaza", phone: "+54 351 555-2020", verified: true,
    description: "Muebles a medida en melamina y madera maciza. Placares, bajo mesadas y esquineros.",
    media: [
      { type: MediaType.OBRA, caption: "Placard con puertas corredizas", img: ["🪚 Placard", 30] },
      { type: MediaType.OBRA, caption: "Bajo mesada esquinero", img: ["🪚 Esquinero", 60] },
    ],
    refs: [{ name: "Inmobiliaria Norte", phone: "+54 351 555-0000" }],
    reviews: [{ by: "Florencia D.", stars: 5, text: "Quedó hermoso el placard, muy prolijo.", date: "2026-10-22" }],
  },
];

async function main() {
  // 1) Limpiar solo datos de prueba (cascade borra perfiles, fotos, referencias y reseñas)
  const { count } = await db.user.deleteMany({ where: { email: { endsWith: `@${SEED_DOMAIN}` } } });
  if (count) console.log(`Borrados ${count} usuarios de prueba anteriores`);

  // 2) Resolver ubicaciones en Georef (una consulta por zona)
  const zones = [...new Set(PROFILES.map((p) => p.zone))];
  const ubic = Object.fromEntries(await Promise.all(zones.map(async (z) => [z, await ubicacion(z)] as const)));
  for (const z of zones) console.log(`  ${z} → ${ubic[z].localidadNombre} (${ubic[z].localidadId}, depto. ${ubic[z].departamento})`);

  // 3) Reseñadores
  const reviewerNames = [...new Set(PROFILES.flatMap((p) => p.reviews.map((r) => r.by)))];
  const reviewers = new Map<string, string>();
  for (const name of reviewerNames) {
    const u = await db.user.create({ data: { name, email: emailFor(name) } });
    reviewers.set(name, u.id);
  }

  // 4) Profesionales con su perfil
  // Datos de servicio de ejemplo (el boceto no los tenía)
  const EXTRA: Record<string, { trades?: string[]; experienceYears: number; urgent24h: boolean; schedule: string; visitFee: number | null; paymentMethods: string[]; coverageKm: number; featured?: boolean }> = {
    "Martín Gómez": { experienceYears: 12, urgent24h: true, schedule: "Lun a Sáb de 8 a 20", visitFee: 0, paymentMethods: ["efectivo", "transferencia", "mercadopago"], coverageKm: 25, featured: true },
    "Rosa Fernández": { experienceYears: 8, urgent24h: false, schedule: "Lun a Vie de 9 a 19, con turno", visitFee: null, paymentMethods: ["efectivo", "mercadopago"], coverageKm: 20 },
    "Javier Sosa": { trades: ["gasista", "plomero"], experienceYears: 15, urgent24h: true, schedule: "Todos los días", visitFee: 8000, paymentMethods: ["efectivo", "transferencia"], coverageKm: 30 },
    "Lucas Herrera": { trades: ["aire", "electricista"], experienceYears: 5, urgent24h: false, schedule: "Lun a Sáb de 9 a 18", visitFee: 5000, paymentMethods: ["transferencia", "mercadopago", "debito", "credito"], coverageKm: 15 },
    "Ricardo Paz": { experienceYears: 20, urgent24h: true, schedule: "", visitFee: null, paymentMethods: ["efectivo"], coverageKm: 20 },
    "Nicolás Ruiz": { experienceYears: 10, urgent24h: false, schedule: "Lun a Vie de 8 a 17", visitFee: 0, paymentMethods: ["efectivo", "transferencia"], coverageKm: 40 },
  };

  for (const p of PROFILES) {
    const stars = p.reviews.map((r) => r.stars);
    const avg = stars.length ? stars.reduce((a, b) => a + b, 0) / stars.length : 0;
    const { trades, featured, ...extra } = EXTRA[p.name] ?? { experienceYears: 0, urgent24h: false, schedule: "", visitFee: null, paymentMethods: [], coverageKm: 15 };
    await db.user.create({
      data: {
        name: p.name,
        email: emailFor(p.name),
        profile: {
          create: {
            name: p.name,
            phone: normalizePhone(p.phone) ?? p.phone,
            trades: trades ?? [p.trade],
            ...extra,
            featuredUntil: featured ? new Date(Date.now() + 30 * 86_400_000) : null,
            refsConsent: true,
            description: p.description,
            ...ubic[p.zone],
            verificationStatus: p.verified ? "APPROVED" : "NONE",
            ratingCount: stars.length,
            ratingAvg: avg,
            ratingScore: ratingScore(avg, stars.length),
            media: { create: p.media.map((m) => ({ type: m.type, caption: m.caption, url: placeholderImg(...m.img) })) },
            references: { create: p.refs },
            reviews: {
              create: p.reviews.map((r) => ({
                authorId: reviewers.get(r.by)!,
                stars: r.stars,
                text: r.text,
                contacted: true,
                createdAt: new Date(`${r.date}T12:00:00-03:00`),
                updatedAt: new Date(`${r.date}T12:00:00-03:00`),
              })),
            },
            // Los reseñadores lo contactaron por la plataforma
            events: {
              create: p.reviews.map((r) => ({ type: "CONTACT" as const, userId: reviewers.get(r.by)!, createdAt: new Date(`${r.date}T10:00:00-03:00`) })),
            },
          },
        },
      },
    });
  }

  const [users, profiles, reviews] = await Promise.all([db.user.count(), db.profile.count(), db.review.count()]);
  console.log(`Seed OK → usuarios: ${users}, perfiles: ${profiles}, reseñas: ${reviews}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
