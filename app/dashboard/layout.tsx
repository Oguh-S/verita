"use client";
import BrandLockup from "@/components/brand-lockup";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useDashboardRole, type UserRole } from "./role-context";
import { supabase } from "@/lib/supabase";

const roleDetails: Record<
  UserRole,
  { name: string; description: string; initial: string }
> = {
  creator: {
    name: "Project Creator",
    description: "Creator Workspace",
    initial: "C",
  },
  donor: {
    name: "Community Donor",
    description: "Donor Workspace",
    initial: "D",
  },
  reviewer: {
    name: "Project Reviewer",
    description: "Review Workspace",
    initial: "R",
  },
  admin: {
    name: "Administrator",
    description: "Admin Workspace",
    initial: "A",
  },
};

const navigationByRole: Record<
  UserRole,
  { label: string; href: string; icon: string }[]
> = {
  creator: [
    { label: "Overview", href: "/dashboard", icon: "⌂" },
    { label: "My Projects", href: "/dashboard/projects", icon: "▣" },
    { label: "Milestones", href: "/dashboard/milestones", icon: "◷" },
    { label: "AI Assessments", href: "/dashboard/assessments", icon: "✧" },
  ],
  donor: [
    { label: "Overview", href: "/dashboard", icon: "⌂" },
    { label: "Explore Projects", href: "/projects", icon: "▣" },
    {
      label: "My Contributions",
      href: "/dashboard/contributions",
      icon: "↗",
    },
  ],
  reviewer: [
    { label: "Overview", href: "/dashboard", icon: "⌂" },
    { label: "Review Projects", href: "/dashboard/reviews", icon: "✓" },
    {
      label: "Milestone Verification",
      href: "/dashboard/milestones/review",
      icon: "◷",
    },
    { label: "AI Assessments", href: "/dashboard/assessments", icon: "✧" },
  ],

    
  admin: [
    { label: "Overview", href: "/dashboard", icon: "⌂" },
    {
      label: "Platform Projects",
      href: "/dashboard/admin/projects",
      icon: "▣",
    },
    {
      label: "Manage Users",
      href: "/dashboard/admin/users",
      icon: "♙",
    },
    {
      label: "Manage Reviewers",
      href: "/dashboard/admin/reviewers",
      icon: "✓",
    },
    {
      label: "Review Queue",
      href: "/dashboard/reviews",
      icon: "◷",
    },
  ],

};

const pageTitles: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/projects": "My Projects",
  "/dashboard/projects/new": "New Project",
  "/dashboard/contributions": "My Contributions",
  "/dashboard/milestones": "Milestones",
  "/dashboard/milestones/review": "Milestone Verification",
  "/dashboard/profile": "Profile & Settings",
  "/dashboard/assessments": "AI Assessments",
  "/dashboard/reviews": "Review Projects",
};

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const { role, loading, displayName, email } = useDashboardRole();

  const currentRole = roleDetails[role];
  const navigation = navigationByRole[role];
  const allowedPaths: Record<UserRole, string[]> = {
    creator: ["/dashboard", "/dashboard/projects", "/dashboard/milestones", "/dashboard/assessments", "/dashboard/profile"],
    donor: ["/dashboard", "/dashboard/contributions", "/dashboard/profile"],
    reviewer: ["/dashboard", "/dashboard/reviews", "/dashboard/milestones/review", "/dashboard/assessments", "/dashboard/profile"],
    admin: ["/dashboard", "/dashboard/admin", "/dashboard/reviews", "/dashboard/profile"],
  };
  const hasAccess = allowedPaths[role].some((path) =>
    path === "/dashboard" ? pathname === path : pathname === path || pathname.startsWith(`${path}/`)
  );

  useEffect(() => {
    if (!loading && !hasAccess) router.replace("/dashboard");
  }, [hasAccess, loading, router]);

  const currentTitle =
    pageTitles[pathname] ||
    (pathname.startsWith("/dashboard/admin")
      ? "Platform Management"
      : "Project Review");

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  };

  if (loading || !hasAccess) {
    return <main className="dashboardLayout" aria-live="polite">Loading your workspace…</main>;
  }

  return (
    <main className="dashboardLayout">
      <aside className="dashboardSidebar">
        <BrandLockup className="dashboardLogo" />

        <div className="sidebarLabel">WORKSPACE</div>

        <nav className="dashboardNav">
          {navigation.map((item) => (
            <Link
              href={item.href}
              key={item.href}
              className={`dashboardNavLink ${
                isActive(item.href) ? "activeDashboardLink" : ""
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebarLabel sidebarAccountLabel">
          ACCOUNT
        </div>

        <nav className="dashboardNav">
          <Link
            href="/dashboard/profile"
            className={`dashboardNavLink ${
              isActive("/dashboard/profile")
                ? "activeDashboardLink"
                : ""
            }`}
          >
            <span>♙</span>
            Profile & Settings
          </Link>
        </nav>

        <div className="sidebarBottom">
          <div className="sidebarHelp">
            <span>Need a hand?</span>
            <p>We're here to help you make an impact.</p>
            <Link href="/about">Learn about Verita →</Link>
          </div>

          <button
            type="button"
            className="dashboardLogout"
            onClick={async () => {
              await supabase?.auth.signOut();
              router.replace("/login");
            }}
          >
            ↩ Log out
          </button>
        </div>
      </aside>

      <section className="dashboardMain">
        <header className="dashboardTopbar">
          <span className="dashboardBreadcrumb">
            Workspace / {currentTitle}
          </span>
          <span className="networkBadge" aria-label="Solana Devnet testing only">SOLANA DEVNET · TEST SOL</span>

          <span className="networkBadge" aria-label="Solana Devnet testing only">SOLANA DEVNET · TEST SOL</span>
          <div className="dashboardTopActions">
            <button
              className="notificationButton"
              aria-label="Notifications"
            >
              ♧
              <span />
            </button>

            <div className="dashboardUser">
              <div className="userAvatar">
                {(displayName || email || currentRole.initial).slice(0, 1).toUpperCase()}
              </div>

              <div>
                <strong>{displayName || currentRole.name}</strong>
                <small>{email || currentRole.description}</small>
              </div>
            </div>
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}
