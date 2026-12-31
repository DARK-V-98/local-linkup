import AppShell from "@/components/layout/AppShell";
import { Link } from "react-router-dom";
import { usePageTitle } from "@/lib/usePageTitle";

export default function About() {
  usePageTitle("About Needlyy");
  return (
    <AppShell fullBleed>
      <div className="pb-10">
        {/* Hero Section */}
        <section className="relative py-24 md:py-32 overflow-hidden bg-white">
          <div className="container mx-auto relative text-center">
            <span className="inline-flex items-center gap-2 bg-foreground/5 rounded-full px-4 py-1.5 text-xs font-bold text-foreground/70 mb-6">
              <i className="fas fa-circle-info text-primary" /> Our Story
            </span>
            <h1 className="text-4xl md:text-7xl font-black tracking-tight leading-tight">
              Empowering Sri Lanka's <br />
              <span className="text-gradient-brand">local talent.</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
              Needlyy is a Sri Lankan marketplace, built to connect skilled professionals with buyers who value quality and reliability.
            </p>
          </div>
        </section>

        {/* Vision/Mission */}
        <section className="container mx-auto py-24 grid lg:grid-cols-2 gap-16 items-center">
          <div className="relative group">
            <div className="relative aspect-square rounded-[3rem] bg-slate-900 overflow-hidden shadow-glass border border-white/10">
              <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center">
                <div className="w-24 h-24 rounded-3xl bg-gradient-brand grid place-items-center mb-8 shadow-glow animate-float">
                  <i className="fas fa-eye text-4xl text-primary-foreground" />
                </div>
                <h3 className="text-3xl font-black text-white mb-4">Our Vision</h3>
                <p className="text-slate-300 leading-relaxed">
                  To become the digital backbone of Sri Lanka's service economy, where every skill is valued and every connection is secure.
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-10">
            <div>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight">Why we built Needlyy</h2>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                Finding a reliable plumber, a talented web developer, or a dedicated tutor shouldn't be a gamble. We built Needlyy to solve the trust gap in the local service market.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-6">
              {[
                { icon: "fa-shield-halved", title: "Trust First", desc: "Sellers with a badge have had their documents reviewed by our team." },
                { icon: "fa-bolt", title: "Easy Booking", desc: "Send a booking request and message sellers in one place." },
                { icon: "fa-lock", title: "Protected Payments", desc: "Online payments are held until you confirm the job is done." },
                { icon: "fa-face-smile", title: "Honest Reviews", desc: "Leave feedback after a job to help the next customer." },
              ].map((f) => (
                <div key={f.title} className="bg-card border border-border rounded-2xl p-6 hover:shadow-soft transition">
                  <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary/10 text-primary mb-4">
                    <i className={`fas ${f.icon}`} />
                  </span>
                  <h4 className="font-bold text-foreground">{f.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto py-24">
          <div className="bg-gradient-brand rounded-[3rem] p-12 md:p-20 text-center text-primary-foreground shadow-glow relative overflow-hidden">
            <div className="relative">
              <h2 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">Be part of the journey.</h2>
              <p className="mt-6 text-lg opacity-90 max-w-xl mx-auto">
                Join the Sri Lankans who are changing the way they work and hire.
              </p>
              <div className="flex flex-wrap justify-center gap-4 mt-10">
                <Link to="/role-selection?mode=register" className="bg-white text-primary px-8 py-4 rounded-full font-bold shadow-soft hover:scale-105 transition">
                  Join as a Seller
                </Link>
                <Link to="/register/buyer" className="bg-primary-foreground/20 backdrop-blur border border-white/20 text-white px-8 py-4 rounded-full font-bold hover:bg-white/30 transition">
                  Sign up as a Buyer
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
