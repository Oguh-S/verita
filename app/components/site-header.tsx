"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import BrandMark from "@/components/brand-mark";

const navigation = [
  { href: "/projects", label: "Projects" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/transparency", label: "Transparency" },
];

function initials(user: User) {
  const name = typeof user.user_metadata?.full_name === "string"
    ? user.user_metadata.full_name
    : user.email || "Verita user";
  return name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setReady(true);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (active && !error) {
        setUser(data.session?.user ?? null);
        setReady(true);
      } else if (active) {
        setReady(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  async function signOut() {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) return;
    }
    setUser(null);
    setMenuOpen(false);
    router.refresh();
    router.push("/");
  }

  const accountLabel = user?.user_metadata?.full_name || user?.email || "Your account";
  const isActive = (href: string) => href === "/projects"
    ? pathname === "/projects" || pathname.startsWith("/projects/")
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="siteHeader">
      <nav className="siteHeaderInner" aria-label="Main navigation">
        <Link className="siteBrand" href="/" aria-label="Verita home">
          <BrandMark />
          <span className="siteBrandWord">verita<span>.</span></span>
        </Link>

        <div className="siteNavLinks">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className={isActive(item.href) ? "active" : undefined} aria-current={isActive(item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </div>

        <div className="siteNavActions">
          {!ready ? <span className="siteAuthPlaceholder" aria-label="Checking sign in status" /> : user ? (
            <>
              <Link href="/dashboard" className="siteAccountLink">
                <span className="siteAvatar" aria-hidden="true">{initials(user)}</span>
                <span className="siteAccountText"><small>Signed in</small><strong>{accountLabel}</strong></span>
              </Link>
              <button type="button" className="siteSignOut" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <Link href="/login" className="siteLoginLink">Log in</Link>
              <Link href="/register" className="sitePrimaryLink">Get involved <span aria-hidden="true">↗</span></Link>
            </>
          )}
          <button className="siteMenuButton" type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <span /> <span />
          </button>
        </div>

        {menuOpen && <div className="siteMobileMenu">
          {navigation.map((item) => <Link key={item.href} href={item.href} className={isActive(item.href) ? "active" : undefined}>{item.label}</Link>)}
          {ready && (user ? <><Link href="/dashboard">Dashboard · {accountLabel}</Link><button type="button" onClick={signOut}>Sign out</button></> : <><Link href="/login">Log in</Link><Link href="/register">Get involved ↗</Link></>)}
        </div>}
      </nav>
    </header>
  );
}
