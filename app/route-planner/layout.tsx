import type { Metadata } from "next";

export const metadata: Metadata = { title: "Route planner" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
