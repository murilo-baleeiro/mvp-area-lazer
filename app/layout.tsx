import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MVP Área Lazer",
  description: "MVP para gestão de área de lazer",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
