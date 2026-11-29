import type { Metadata } from "next";
import { DashboardRoleProvider } from "./dashboard/role-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Verita | Transparent Community Funding",
  description:
    "Fund meaningful projects with transparent contributions, milestone approvals and secure Solana escrow.",
  icons: { icon: "/icon.png", shortcut: "/icon.png", apple: "/icon.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <DashboardRoleProvider>
          {children}
        </DashboardRoleProvider>
      </body>
    </html>
  );
}
