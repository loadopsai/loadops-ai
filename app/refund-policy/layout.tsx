import type { Metadata } from "next";

export const metadata: Metadata = { title: "Refund policy" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
