import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetPlayer } from "@workspace/api-client-react";
import { Gem, Home, Sparkles, HeartPulse, BookOpen, Store } from "lucide-react";
import { useEffect } from "react";

import GardenPage from "@/pages/garden";
import GachaPage from "@/pages/gacha";
import BreedPage from "@/pages/breed";
import CatalogPage from "@/pages/catalog";
import MarketplacePage from "@/pages/marketplace";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

const NAV = [
  { href: "/", label: "Garden", icon: Home },
  { href: "/gacha", label: "Discovery", icon: Gem },
  { href: "/breed", label: "Nursery", icon: HeartPulse },
  { href: "/marketplace", label: "Market", icon: Store },
  { href: "/catalog", label: "Field Guide", icon: BookOpen },
] as const;

function Navigation() {
  const [location] = useLocation();
  const { data: player } = useGetPlayer();

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-serif text-base font-bold tracking-tight text-white">Rock Snail Garden</span>
          </div>
          <div className="hidden items-center gap-0.5 md:flex">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  location === href ? "bg-white/10 text-white" : "text-muted-foreground hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {player ? (
            <div className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 ring-1 ring-white/10">
              <Gem className="h-4 w-4 text-primary" />
              <span className="font-mono text-sm font-medium text-primary">{player.gems.toLocaleString()}</span>
            </div>
          ) : (
            <div className="h-8 w-20 rounded-full bg-white/5 animate-pulse" />
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex w-full items-center justify-around border-t border-white/5 px-2 py-2 md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium transition-colors ${
              location === href ? "text-primary" : "text-muted-foreground hover:text-white"
            }`}
          >
            <Icon className="h-5 w-5" /> {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function AppRouter() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navigation />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={GardenPage} />
          <Route path="/gacha" component={GachaPage} />
          <Route path="/breed" component={BreedPage} />
          <Route path="/marketplace" component={MarketplacePage} />
          <Route path="/catalog" component={CatalogPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function ThemeLoader() {
  useEffect(() => { document.documentElement.classList.add("dark"); }, []);
  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeLoader />
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRouter />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
