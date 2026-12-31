import BrandMark from "@/components/BrandMark";
import { Link } from "react-router-dom";
import { ReactNode } from "react";

interface AuthShellProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
}

export default function AuthShell({ eyebrow, title, subtitle, children, footer, maxWidth = "max-w-3xl" }: AuthShellProps) {
  return (
    <main className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Logo bar */}
        <Link to="/" className="inline-flex items-center gap-2 group">
          <BrandMark size={44}/><span className="text-xl font-semibold tracking-tight text-slate-900">Needlyy</span>
        </Link>

        <div className={`mx-auto ${maxWidth} mt-10 md:mt-14`}>
          <div className="text-center mb-8">
            {eyebrow && (
              <span className="inline-flex items-center gap-2 bg-foreground/5 border border-border rounded-full px-4 py-1.5 text-xs font-bold text-foreground/70">
                {eyebrow}
              </span>
            )}
            <h1 className="mt-4 text-3xl md:text-5xl font-black tracking-tight leading-tight">{title}</h1>
            {subtitle && <p className="mt-3 text-muted-foreground max-w-xl mx-auto">{subtitle}</p>}
          </div>

          <div className="bg-white border border-border rounded-2xl p-6 md:p-10">
            {children}
          </div>

          {footer && <div className="text-center mt-6 text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </main>
  );
}
