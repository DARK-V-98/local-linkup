import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";
import { ReactNode } from "react";

/** Public page frame: top navigation, content, footer, and the mobile tab bar. */
export default function AppShell({
  children,
  fullBleed = false,
  contentClassName = "",
}: {
  children: ReactNode;
  fullBleed?: boolean;
  contentClassName?: string;
}) {
  return (
    <div className="app-frame min-h-screen bg-white flex flex-col">
      <Header />
      <main className={`flex-1 min-w-0 ${fullBleed ? "" : "w-full max-w-[1240px] mx-auto px-4 md:px-6 pt-6 pb-10"} ${contentClassName}`}>
        {children}
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
