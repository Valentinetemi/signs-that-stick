import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Signs that stick",
  description:
    "Spaced retrieval ASL practice for hearing family members of Deaf people.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
