import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Commodity Intelligence Assistant",
  description: "Portfolio-aware market intelligence dashboard for the ION India Hackathon 2026 MVP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
