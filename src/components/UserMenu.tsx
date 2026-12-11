import Link from "next/link";
import { signOut } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getMainTrades } from "@/lib/trades";
import Avatar from "./Avatar";
import Dropdown from "./Dropdown";
import GoogleIcon from "./GoogleIcon";

/** Datos del usuario para los menús (lee la sesión: va dentro de <Suspense>). */
async function loadMenuUser() {
  const session = await getSession();
  const user = session?.user;
  if (!user) return null;
  const hasProfile = user.id ? (await db.profile.count({ where: { userId: user.id } })) > 0 : false;
  return {
    name: user.name ?? user.email ?? "Usuario",
    image: user.image,
    email: user.email,
    hasProfile,
    admin: isAdmin(session),
  };
}

type MenuUser = NonNullable<Awaited<ReturnType<typeof loadMenuUser>>>;

function AccountLinks({ user, item }: { user: MenuUser; item: string }) {
  return (
    <>
      {user.hasProfile && (
        <Link href="/publicar" className={item}>
          ✏️ Editar mi perfil
        </Link>
      )}
      <Link href="/pedidos" className={item}>
        📝 Mis pedidos
      </Link>
      <Link href="/favoritos" className={item}>
        ❤️ Favoritos
      </Link>
      <Link href="/cuenta" className={item}>
        ⚙️ Mi cuenta
      </Link>
      {user.admin && (
        <Link href="/admin" className={item}>
          🛡️ Administración
        </Link>
      )}
    </>
  );
}

function SignOutForm({ item }: { item: string }) {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
      className="border-t border-line"
    >
      <button type="submit" className={`${item} w-full cursor-pointer text-left`}>
        🚪 Salir
      </button>
    </form>
  );
}

/** Menú de escritorio (header). */
export default async function UserMenu() {
  const user = await loadMenuUser();

  if (!user) {
    return (
      <>
        <Link href="/publicar" className="btn btn-ghost">
          ＋ Publicar mi perfil
        </Link>
        <Link href="/ingresar" className="btn border-transparent">
          <GoogleIcon />
          Ingresar
        </Link>
      </>
    );
  }

  const item = "block px-4 py-2 text-ink no-underline hover:bg-brand-soft";
  return (
    <>
      {user.hasProfile ? (
        <Link href="/mi-panel" className="btn btn-primary border-transparent">
          📊 Mi panel
        </Link>
      ) : (
        <Link href="/publicar" className="btn btn-primary border-transparent">
          ＋ Publicar mi perfil
        </Link>
      )}
      <Dropdown
        className="relative [&[open]>summary]:bg-white/30"
        summary={
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-card px-1.5 py-1 text-[.92rem] font-semibold [&::-webkit-details-marker]:hidden">
            <Avatar name={user.name} image={user.image} />
            <span className="max-w-32 truncate">{user.name}</span> ▾
          </summary>
        }
      >
        <nav className="absolute right-0 z-50 mt-1 w-52 overflow-hidden rounded-card bg-white py-1 text-[.92rem] shadow-[0_4px_16px_rgba(0,0,0,.18)]">
          <AccountLinks user={user} item={item} />
          <SignOutForm item={item} />
        </nav>
      </Dropdown>
    </>
  );
}

export function UserMenuSkeleton() {
  return <div className="h-[34px] w-32 animate-pulse rounded-card bg-white/40" aria-hidden="true" />;
}

/** Contenido del menú hamburguesa (mobile). */
export async function MobileMenuLinks() {
  const [user, trades] = await Promise.all([loadMenuUser(), getMainTrades()]);
  const item = "flex items-center gap-3 px-5 py-3 text-ink no-underline hover:bg-brand-soft";
  const title = "px-5 pt-4 pb-1 text-[.75rem] font-semibold tracking-wide text-muted uppercase";

  return (
    <>
      <div className="bg-header py-4 pr-14 pl-5 text-header-ink">
        {user ? (
          <div className="flex items-center gap-3">
            <Avatar name={user.name} image={user.image} />
            <div className="min-w-0">
              <div className="truncate font-semibold">{user.name}</div>
              {user.email && <div className="truncate text-[.82rem] opacity-80">{user.email}</div>}
            </div>
          </div>
        ) : (
          <>
            <p className="mb-3 text-[.95rem] font-semibold">Ingresá para dejar reseñas y pedir presupuestos</p>
            <Link href="/ingresar" className="btn w-full justify-center border-transparent bg-white">
              <GoogleIcon /> Ingresar con Google
            </Link>
          </>
        )}
      </div>

      <nav aria-label="Menú principal" className="pb-4 text-[.95rem]">
        <Link href="/" className={item}>
          🏠 Inicio
        </Link>
        {user?.hasProfile ? (
          <Link href="/mi-panel" className={item}>
            📊 Mi panel
          </Link>
        ) : (
          <Link href="/publicar" className={item}>
            ＋ Publicar mi perfil
          </Link>
        )}
        <Link href="/pedidos/nuevo" className={item}>
          🧾 Pedir presupuesto
        </Link>
        {user && <AccountLinks user={user} item={item} />}

        <div className={title}>Explorar</div>
        <Link href="/?sort=rating" className={item}>
          ⭐ Mejor calificados
        </Link>
        <Link href="/?verified=1" className={item}>
          ✅ Con certificado
        </Link>
        <Link href="/?urgent=1" className={item}>
          🚨 Urgencias 24 h
        </Link>

        <div className={title}>Categorías</div>
        {trades.map((t) => (
          <Link key={t.id} href={`/${t.id}`} className={item}>
            <span aria-hidden="true">{t.icon}</span> {t.label}
          </Link>
        ))}

        {user && (
          <div className="mt-2">
            <SignOutForm item={item} />
          </div>
        )}
      </nav>
    </>
  );
}

export function MobileMenuSkeleton() {
  return (
    <div className="space-y-3 p-5" aria-hidden="true">
      <div className="h-12 animate-pulse rounded-card bg-line" />
      <div className="h-6 animate-pulse rounded-card bg-line" />
      <div className="h-6 animate-pulse rounded-card bg-line" />
    </div>
  );
}
