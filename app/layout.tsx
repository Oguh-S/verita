import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import { DashboardRoleProvider } from "./dashboard/role-context";
import "./globals.css";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-roboto",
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
    <html lang="en">
      <body className={roboto.className}>
        <DashboardRoleProvider>
          {children}
        </DashboardRoleProvider>
      </body>
    </html>
  );
}
