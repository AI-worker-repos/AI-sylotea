"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCartStore } from "@/modules/cart/cart-store";
import SearchDrawer, { type SearchProduct } from "@/components/layout/SearchDrawer";

export interface NavCategory {
  slug: string;
  label: string;
  emoji: string;
  description: string;
  image: string;
}

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Header({
  categories = [],
  searchProducts = [],
}: {
  categories?: NavCategory[];
  searchProducts?: SearchProduct[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const totalItems = useCartStore((s) => s.totalItems());
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const toggleDrawer = useCartStore((s) => s.toggleDrawer);
  const cartPage = pathname === "/cart" || pathname.startsWith("/checkout");

  const shopActive = pathname.startsWith("/shop") || pathname.startsWith("/product");
  const activeCategory = pathname === "/shop" ? (searchParams.get("category") ?? "") : "";

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setShopOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setShopOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header
      className={`site-navbar sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md${scrolled ? " scrolled" : ""}`}
    >
      <div className="mx-auto flex h-[4.25rem] max-w-[1320px] items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="shrink-0" aria-label="SyloTea Home">
          <Image
            src="https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp"
            alt="SyloTea"
            width={170}
            height={135}
            priority
            className="navbar-brand"
          />
        </Link>

        <nav className="ml-6 hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Primary">
          {links.slice(0, 2).map((link) => (
            <NavLink key={link.href} href={link.href} active={isActive(pathname, link.href)}>
              {link.label}
            </NavLink>
          ))}

          <div
            className="relative"
            onMouseEnter={() => setShopOpen(true)}
            onMouseLeave={() => setShopOpen(false)}
          >
            <Link
              href="/shop"
              className={`relative inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-semibold uppercase tracking-wide transition-colors ${
                shopActive || shopOpen
                  ? "text-[var(--color-primary)]"
                  : "text-[var(--color-dark)] hover:text-[var(--color-primary)]"
              }`}
              aria-expanded={shopOpen}
              aria-haspopup="true"
              onClick={() => setShopOpen(false)}
            >
              Shop
              <Chevron open={shopOpen} />
              {(shopActive || shopOpen) && (
                <span className="absolute inset-x-3.5 -bottom-1.5 h-0.5 rounded-full bg-[var(--color-primary)]" />
              )}
            </Link>

            <div
              className={`absolute left-1/2 top-full z-50 w-60 -translate-x-1/2 pt-3 transition ${
                shopOpen ? "visible opacity-100" : "invisible opacity-0"
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-[#e8eee4] bg-white py-2 shadow-lg">
                <Link
                  href="/shop"
                  className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
                    pathname === "/shop" && !activeCategory
                      ? "bg-[var(--color-light)] font-semibold text-[var(--color-primary)]"
                      : "text-[var(--color-dark)] hover:bg-[var(--color-light)] hover:text-[var(--color-primary)]"
                  }`}
                >
                  All products
                </Link>
                <p className="px-4 pb-1 pt-2 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[var(--color-muted)]">
                  Categories
                </p>
                {categories.map((cat) => {
                  const href = `/shop?category=${cat.slug}`;
                  const active = activeCategory === cat.slug;
                  return (
                    <Link
                      key={cat.slug}
                      href={href}
                      className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors ${
                        active
                          ? "bg-[var(--color-light)] font-semibold text-[var(--color-primary)]"
                          : "text-[var(--color-dark)] hover:bg-[var(--color-light)] hover:text-[var(--color-primary)]"
                      }`}
                    >
                      <span aria-hidden="true">{cat.emoji}</span>
                      {cat.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <NavLink href="/contact" active={isActive(pathname, "/contact")}>
            Contact
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {/* Account */}
          <Link
            href="/account"
            onClick={() => setMenuOpen(false)}
            aria-current={pathname.startsWith("/account") ? "page" : undefined}
            className={`inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition-colors sm:px-3 ${
              pathname.startsWith("/account")
                ? "bg-[var(--color-light)] text-[var(--color-primary)]"
                : "text-[var(--color-dark)] hover:bg-[var(--color-light)] hover:text-[var(--color-primary)]"
            }`}
            aria-label="Account"
          >
            <svg width={18} height={18} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="hidden sm:inline">Account</span>
          </Link>

          {/* Track Order — always visible (announcement bar is desktop-only) */}
          <Link
            href="/track"
            onClick={() => setMenuOpen(false)}
            aria-current={pathname.startsWith("/track") ? "page" : undefined}
            className={`inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold transition-colors sm:px-3 ${
              pathname.startsWith("/track")
                ? "bg-[var(--color-light)] text-[var(--color-primary)]"
                : "text-[var(--color-dark)] hover:bg-[var(--color-light)] hover:text-[var(--color-primary)]"
            }`}
            aria-label="Track Order"
          >
            <svg width={18} height={18} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <span className="hidden sm:inline">Track</span>
          </Link>

          {/* Search button */}
          <button
            type="button"
            onClick={() => { setMenuOpen(false); setSearchOpen(true); }}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-dark)] transition-colors hover:bg-[var(--color-light)]"
            aria-label="Search products"
          >
            <svg width={20} height={20} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          <CartIcon
            count={mounted ? totalItems : 0}
            active={pathname.startsWith("/cart")}
            pressed={!cartPage && drawerOpen}
            onToggle={
              cartPage
                ? undefined
                : () => {
                    setMenuOpen(false);
                    toggleDrawer();
                  }
            }
          />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-dark)] transition-colors hover:bg-[var(--color-light)] lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <svg width={22} height={22} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <SearchDrawer
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        categories={categories}
        products={searchProducts}
      />

      {menuOpen && (
        <>
          <button
            type="button"
            className="fixed inset-x-0 bottom-0 top-[4.25rem] z-40 bg-black/40 lg:hidden"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
          />
          <nav
            className="absolute inset-x-0 top-full z-50 max-h-[min(75dvh,34rem)] overflow-y-auto border-t border-[#e8eee4] bg-white shadow-xl lg:hidden"
            aria-label="Mobile"
          >
            <div className="mx-auto max-w-[1320px] px-3 py-3">
              {links.slice(0, 2).map((link) => (
                <MobileLink
                  key={link.href}
                  href={link.href}
                  active={isActive(pathname, link.href)}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </MobileLink>
              ))}

              <MobileLink
                href="/shop"
                active={pathname === "/shop" && !activeCategory}
                onClick={() => setMenuOpen(false)}
              >
                Shop
              </MobileLink>
              <p className="px-3 pb-1 pt-3 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-[var(--color-muted)]">
                Categories
              </p>
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2">
                {categories.map((cat) => (
                  <MobileLink
                    key={cat.slug}
                    href={`/shop?category=${cat.slug}`}
                    active={activeCategory === cat.slug}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span aria-hidden="true">{cat.emoji}</span>
                    {cat.label}
                  </MobileLink>
                ))}
              </div>

              <div className="mt-2 border-t border-[#e8eee4] pt-2">
                <MobileLink
                  href="/account"
                  active={isActive(pathname, "/account")}
                  onClick={() => setMenuOpen(false)}
                >
                  Account
                </MobileLink>
                <MobileLink
                  href="/track"
                  active={isActive(pathname, "/track")}
                  onClick={() => setMenuOpen(false)}
                >
                  <span aria-hidden="true" className="inline-flex">
                    <svg width={16} height={16} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                  </span>
                  Track Order
                </MobileLink>
                <MobileLink
                  href="/contact"
                  active={isActive(pathname, "/contact")}
                  onClick={() => setMenuOpen(false)}
                >
                  Contact
                </MobileLink>
              </div>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative rounded-full px-3.5 py-2 text-sm font-semibold uppercase tracking-wide transition-colors ${
        active
          ? "text-[var(--color-primary)]"
          : "text-[var(--color-dark)] hover:text-[var(--color-primary)]"
      }`}
    >
      {children}
      {active && (
        <span className="absolute inset-x-3.5 -bottom-1.5 h-0.5 rounded-full bg-[var(--color-primary)]" />
      )}
    </Link>
  );
}

function MobileLink({
  href,
  onClick,
  active,
  children,
}: {
  href: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-[0.95rem] font-medium transition-colors ${
        active
          ? "bg-[var(--color-light)] text-[var(--color-primary)]"
          : "text-[var(--color-dark)] hover:bg-[var(--color-light)]"
      }`}
    >
      {children}
    </Link>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width={12}
      height={12}
      fill="currentColor"
      viewBox="0 0 20 20"
      className={`mt-px transition-transform ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CartIcon({
  count,
  active,
  pressed,
  onToggle,
}: {
  count: number;
  active: boolean;
  pressed?: boolean;
  onToggle?: () => void;
}) {
  const className = `relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
    active || pressed
      ? "bg-[var(--color-light)] text-[var(--color-primary)]"
      : "text-[var(--color-dark)] hover:bg-[var(--color-light)] hover:text-[var(--color-primary)]"
  }`;
  const icon = (
    <>
      <svg width={22} height={22} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[0.65rem] font-bold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </>
  );

  if (!onToggle) {
    return (
      <Link
        href="/cart"
        aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
        aria-current={active ? "page" : undefined}
        className={className}
      >
        {icon}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
      aria-expanded={pressed}
      aria-controls="cart-drawer"
      className={className}
    >
      {icon}
    </button>
  );
}
