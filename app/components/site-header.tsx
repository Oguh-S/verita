"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import BrandLockup from "@/components/brand-lockup";

const links = [
  { href: "/projects", label: "Explore projects" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/transparency", label: "Transparency" },
];

export default function SiteHeader() {
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      setUser(error ? null : data.user);
      setAuthReady(true);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const activeLink = (href: string) =>
    href === "/projects" ? pathname === href || pathname.startsWith("/projects/") : pathname === href;

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut({ scope: "local" });
    setUser(null);
    setMenuOpen(false);
    router.refresh();
  }

  const displayName = String(user?.user_metadata?.full_name || user?.email || "");
  const initials = displayName ? displayName.trim().slice(0, 1).toUpperCase() : "U";

  return (
    <header className={"navbar siteNavbar" + (menuOpen ? " mobileMenuOpen" : "")}>
      <BrandLockup className="logo siteBrand" />
      <nav className="navLinks siteNavLinks" aria-label="Main navigation">
        {links.map((link) => (
          <Link
            href={link.href}
            key={link.href}
            aria-current={activeLink(link.href) ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {link.label}
          </Link>
        ))}
        {!user && <Link href="/register" className="siteMobileJoin" onClick={() => setMenuOpen(false)}>Get involved ↗</Link>}
      </nav>
      <div className="navActions siteNavActions">
        {user ? (
          <div className="siteSignedInActions">
            <Link href="/dashboard" className="siteDashboardLink" aria-label={"Open dashboard for " + displayName}>
              <span className="siteUserAvatar" aria-hidden="true">{initials}</span>
              <span className="siteDashboardLabel">Dashboard</span>
            </Link>
            <button type="button" className="siteSignOutButton" onClick={() => void signOut()}>Sign out</button>
          </div>
        ) : authReady ? (
          <>
            <Link href="/login" className="loginButton">Log in</Link>
            <Link href="/register" className="navButton">Get involved <span aria-hidden="true">↗</span></Link>
          </>
        ) : (
          <span className="siteAuthPlaceholder" aria-hidden="true" />
        )}
        <button
          className="siteMenuToggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
