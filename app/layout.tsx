import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "HQ Bogotá · Oficina Virtual de Agentes", description: "Centro de mando para prospección, diseño y auditoría de demos en Bogotá." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-CO" suppressHydrationWarning><body>{children}</body></html>;
}
