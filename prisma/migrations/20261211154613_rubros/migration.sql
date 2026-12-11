-- CreateTable
CREATE TABLE "Trade" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "plural" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Trade_pkey" PRIMARY KEY ("id")
);

-- Validaciones (Prisma no genera CHECK)
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_id_slug" CHECK ("id" ~ '^[a-z][a-z0-9-]{1,39}$');
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_label_len" CHECK (char_length("label") BETWEEN 2 AND 40);
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_plural_len" CHECK (char_length("plural") BETWEEN 2 AND 60);
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_icon_len" CHECK (char_length("icon") BETWEEN 1 AND 16);

-- RLS sin políticas: la Data API pública de Supabase no puede leer ni escribir (ver CLAUDE.md)
ALTER TABLE "Trade" ENABLE ROW LEVEL SECURITY;
