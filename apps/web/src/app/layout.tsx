import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "MINDRUSH — Think Fast. Solve Smart. Beat Everyone.",
  description:
    "A competitive brain puzzle platform for logic, memory, and mathematics.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
