import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { ToastProvider } from "@/components/ui/action-toast";

export const metadata: Metadata = {
  title: "Mis Gastos — Control Financiero Personal",
  description:
    "Control personal de gastos, ingresos, cuentas bancarias, tarjetas, bolsillos y cuentas por cobrar",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Mis Gastos",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased overflow-x-hidden`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col overflow-x-hidden">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
