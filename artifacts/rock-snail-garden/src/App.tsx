import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetPlayer } from "@workspace/api-client-react";
import { Gem, Home, Sparkles, HeartPulse, BookOpen } from "lucide-react";
import { useState, useEffect } from "react";

// Pages
import GardenPage from "@/pages/garden";
import GachaPage from "@/pages/gacha";
import BreedPage from "@/pages/breed";
import CatalogPage from "@/pages/catalog";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Navigation() {
  const [location] = useLocation();
  const { data: player } = useGetPlayer();

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/5 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="font-serif text-lg font-bold tracking-tight text-white">
              Rock Snail Garden
            </span>
          </div>
          <div className="hidden items-center gap-1 md:flex">
            <Link href="/" className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${location === "/" ? "bg-white/10 text-white" : "text-muted-foreground hover:bg-white/5 hover:text-white"}`}>
              <Home className="h-4 w-4" /> Garden
            </Link>
            <Link href="/gacha" className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${location === "/gacha" ? "bg-white/10 text-white" : "text-muted-foreground hover:bg-white/5 hover:text-white"}`}>
              <Gem className="h-4 w-4" /> Discovery
            </Link>
            <Link href="/breed" className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${location === "/breed" ? "bg-white/10 text-white" : "text-muted-foreground hover:bg-white/5 hover:text-white"}`}>
              <HeartPulse className="h-4 w-4" /> Nursery
            </Link>
            <Link href="/catalog" className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${location === "/catalog" ? "bg-white/10 text-white" : "text-muted-foreground hover:bg-white/5 hover:text-white"}`}>
              <BookOpen className="h-4 w-4" /> Field Guide
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {player ? (
            <div className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 ring-1 ring-white/10">
              <Gem className="h-4 w-4 text-primary" />
              <span className="font-mono text-sm font-medium text-primary">
                {player.gems.toLocaleString()}
              </span>
            </div>
          ) : (
            <div className="h-8 w-24 rounded-full bg-white/5 animate-pulse" />
          )}
        </div>
      </div>
      
      {/* Mobile Nav */}
      <div className="flex w-full items-center justify-between border-t border-white/5 px-4 py-2 md:hidden">
        <Link href="/" className={`flex flex-col items-center justify-center p-2 text-xs font-medium transition-colors ${location === "/" ? "text-primary" : "text-muted-foreground hover:text-white"}`}>
          <Home className="mb-1 h-5 w-5" /> Garden
        </Link>
        <Link href="/gacha" className={`flex flex-col items-center justify-center p-2 text-xs font-medium transition-colors ${location === "/gacha" ? "text-primary" : "text-muted-foreground hover:text-white"}`}>
          <Gem className="mb-1 h-5 w-5" /> Discovery
        </Link>
        <Link href="/breed" className={`flex flex-col items-center justify-center p-2 text-xs font-medium transition-colors ${location === "/breed" ? "text-primary" : "text-muted-foreground hover:text-white"}`}>
          <HeartPulse className="mb-1 h-5 w-5" /> Nursery
        </Link>
        <Link href="/catalog" className={`flex flex-col items-center justify-center p-2 text-xs font-medium transition-colors ${location === "/catalog" ? "text-primary" : "text-muted-foreground hover:text-white"}`}>
          <BookOpen className="mb-1 h-5 w-5" /> Guide
        </Link>
      </div>
    </nav>
  );
}

function Router() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <Navigation />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={GardenPage} />
          <Route path="/gacha" component={GachaPage} />
          <Route path="/breed" component={BreedPage} />
          <Route path="/catalog" component={CatalogPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function ThemeLoader() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);
  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeLoader />
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
