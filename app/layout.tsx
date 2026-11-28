import type { Metadata } from "next";
import localFont from "next/font/local";
import { DashboardRoleProvider } from "./dashboard/role-context";
import "./globals.css";

const roboto = localFont({
  src: "./fonts/Roboto-Regular.ttf",
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Verita | Transparent Community Funding",
  description:
    "Fund meaningful projects with transparent contributions, milestone approvals and secure Solana escrow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={roboto.variable}>
      <body>
        <DashboardRoleProvider>
          {children}
        </DashboardRoleProvider>
      </body>
    </html>
  );
}
