"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export type UserRole = "creator" | "donor" | "reviewer" | "admin";
interface DashboardRoleContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  displayName: string;
  setDisplayName: (name: string) => void;
  email: string;
  loading: boolean;
}
const DashboardRoleContext = createContext<DashboardRoleContextType | undefined>(undefined);
const validRoles = new Set<UserRole>(["creator", "donor", "reviewer", "admin"]);

export function DashboardRoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<UserRole>("donor");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!pathname.startsWith("/dashboard")) return;
    let active = true;
    setLoading(true);
    async function loadAccount() {
      if (!supabase) {
        router.replace("/login");
        if (active) setLoading(false);
        return;
      }
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !user) {
        router.replace("/login");
        setLoading(false);
        return;
      }
      setEmail(user.email || "");
      const { data: profile } = await supabase.from("profiles")
        .select("role,full_name").eq("id", user.id).maybeSingle();
      if (!active) return;
      const accountRole = profile?.role as UserRole | undefined;
      setRole(accountRole && validRoles.has(accountRole) ? accountRole : "donor");
      setDisplayName(profile?.full_name || String(user.user_metadata?.full_name || ""));
      setLoading(false);
    }
    void loadAccount();
    const { data: { subscription } } = supabase?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login");
    }) ?? { data: { subscription: undefined } };
    return () => { active = false; subscription?.unsubscribe(); };
  }, [pathname, router]);

  return <DashboardRoleContext.Provider value={{ role, setRole, displayName, setDisplayName, email, loading }}>{children}</DashboardRoleContext.Provider>;
}

export function useDashboardRole() {
  const context = useContext(DashboardRoleContext);
  if (!context) throw new Error("useDashboardRole must be used within DashboardRoleProvider");
  return context;
}
