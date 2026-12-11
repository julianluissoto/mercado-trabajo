/**
 * Crea (o actualiza) el bucket público "media" en Supabase Storage con límite de tamaño y tipos.
 * Correr una vez: npm run storage:setup
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: [".env.local", ".env"], quiet: true }); // el que exista (como Next.js)

const BUCKET = "media";
const options = {
  public: true,
  fileSizeLimit: "5MB",
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
};

function supabaseUrl() {
  if (process.env.SUPABASE_URL) return process.env.SUPABASE_URL;
  const ref = new URL(process.env.DATABASE_URL ?? "").username.split(".")[1];
  return `https://${ref}.supabase.co`;
}

async function main() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en .env (o .env.local)");
  const supabase = createClient(supabaseUrl(), key, { auth: { persistSession: false } });

  const { data: existing } = await supabase.storage.getBucket(BUCKET);
  const { error } = existing
    ? await supabase.storage.updateBucket(BUCKET, options)
    : await supabase.storage.createBucket(BUCKET, options);
  if (error) throw error;
  console.log(`Bucket "${BUCKET}" ${existing ? "actualizado" : "creado"}: público, máx. 5 MB, JPG/PNG/WebP.`);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exitCode = 1;
});
