import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: "DropStream — Personal inbox",
  description: "A calm workspace for everything you want to save.",
  appleWebApp: { capable: true, title: "DropStream" },
};
export const viewport: Viewport = { themeColor: "#f7f8fc" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<ServiceWorker /></body></html>;
}
