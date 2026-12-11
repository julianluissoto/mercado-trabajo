import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import Logo from "./Logo";
import MobileMenu from "./MobileMenu";
import UserMenu, { MobileMenuLinks, MobileMenuSkeleton, UserMenuSkeleton } from "./UserMenu";

export default function Header() {
  return (
    <header className="sticky top-0 z-20 bg-header text-header-ink shadow-[0_1px_0_rgba(0,0,0,.1)]">
      <div className="wrap flex h-[60px] items-center justify-between gap-4 max-nav:h-auto max-nav:flex-wrap max-nav:py-2.5">
        <div className="flex items-center gap-1">
          <MobileMenu>
            <Suspense fallback={<MobileMenuSkeleton />}>
              <MobileMenuLinks />
            </Suspense>
          </MobileMenu>
          <Logo />
        </div>

        {/* GET /?q=… — el listado lo lee en el paso 4 */}
        <Form
          action="/"
          role="search"
          className="flex max-w-[600px] flex-1 rounded-[2px] bg-white shadow-[0_1px_2px_rgba(0,0,0,.2)] max-nav:order-3 max-nav:max-w-none max-nav:basis-full"
        >
          <input
            name="q"
            type="search"
            placeholder="Buscar oficios, servicios y más…"
            aria-label="Buscar"
            className="min-w-0 flex-1 rounded-l-[2px] px-3.5 py-2.5 text-[.95rem] text-ink outline-none"
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="cursor-pointer rounded-r-[2px] border-l border-line px-3.5 text-muted"
          >
            🔍
          </button>
        </Form>

        <nav className="flex items-center gap-2 max-nav:hidden" aria-label="Cuenta">
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </nav>
      </div>

      <SubNav />
    </header>
  );
}

function SubNav() {
  const item = "text-header-ink no-underline hover:underline";
  return (
    <div className="wrap flex gap-[18px] overflow-x-auto pb-2.5 max-nav:hidden text-[.85rem] whitespace-nowrap opacity-85">
      <span>📍 Córdoba</span>
      <Link href="/#oficios" className={item}>
        Categorías ▾
      </Link>
      <Link href="/?sort=rating" className={item}>
        Mejor calificados
      </Link>
      <Link href="/?verified=1" className={item}>
        Con certificado
      </Link>
      <span>Ayuda</span>
    </div>
  );
}
