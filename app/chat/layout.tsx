import GlobalCallProvider from "@/app/component/GlobalCallProvider";

// Calls work only on these pages, so other visitors never listen for them.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <GlobalCallProvider>{children}</GlobalCallProvider>;
}
