import { Link, useLocation } from "wouter";
import React from "react";
import { Ghost, Menu, X } from "lucide-react";
import { useState } from "react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/track", label: "Track" },
  { href: "/wrapped", label: "Wrapped" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground dark">
      <nav className="border-b border-border/50 sticky top-0 z-50 bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold text-xl tracking-tighter text-primary flex items-center gap-2">
            <Ghost className="w-6 h-6" /> JSW
          </Link>

          {/* Desktop nav */}
          <div className="hidden sm:flex gap-6 items-center text-sm font-medium">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`transition-colors hover:text-primary ${
                  location === n.href ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </div>

          {/* Mobile menu button */}
          <button
            className="sm:hidden p-2 rounded-lg hover:bg-card transition-colors"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="sm:hidden border-t border-border/50 bg-background/95 backdrop-blur-sm">
            <div className="container mx-auto px-4 py-3 flex flex-col gap-1">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-card ${
                    location === n.href ? "text-primary bg-primary/5" : "text-muted-foreground"
                  }`}
                >
                  {n.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>

      <main className="flex-1 flex flex-col">
        {children}
      </main>

      <footer className="py-8 border-t border-border/50 text-center text-sm text-muted-foreground">
        <p>Job Search Wrapped · Built for job seekers, by a job seeker</p>
      </footer>
    </div>
  );
}
