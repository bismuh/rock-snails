import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetPlayer, useGetRockTypes, useGachaPull,
  getGetPlayerQueryKey, getGetSnailsQueryKey, getGetPlayerSummaryQueryKey,
} from "@workspace/api-client-react";
import { Gem, Sparkles, Star, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const rarityColors: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

const rarityBg: Record<string, string> = {
  common: "rgba(156,163,175,0.08)",
  uncommon: "rgba(52,211,153,0.08)",
  rare: "rgba(96,165,250,0.12)",
  legendary: "rgba(245,158,11,0.15)",
};

interface PulledSnail {
  name: string;
  rockType: string;
  rarity: string;
  shellColor: string;
  bodyColor: string;
  crystalMineralType: string;
  crystalMineralColor: string;
}

function SnailRevealCard({ snail, index }: { snail: PulledSnail; index: number }) {
  const rc = rarityColors[snail.rarity] ?? "#9ca3af";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, rotateY: 180 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1, ease: "backOut" }}
      className="relative flex flex-col items-center rounded-2xl border p-4 text-center"
      style={{
        borderColor: `${rc}40`,
        backgroundColor: rarityBg[snail.rarity] ?? "rgba(255,255,255,0.03)",
        boxShadow: snail.rarity === "legendary" ? `0 0 30px ${rc}40` : undefined,
      }}
    >
      {snail.rarity === "legendary" && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-2xl opacity-20"
          style={{ background: `conic-gradient(from 0deg, ${rc}, transparent, ${rc})` }}
        />
      )}

      <svg width="64" height="64" viewBox="0 0 80 80" fill="none" className="relative">
        <ellipse cx="38" cy="58" rx="22" ry="10" fill={snail.bodyColor} opacity="0.9" />
        <ellipse cx="60" cy="55" rx="9" ry="7" fill={snail.bodyColor} />
        <line x1="62" y1="50" x2="64" y2="43" stroke={snail.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="58" y1="49" x2="60" y2="42" stroke={snail.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="64" cy="42" r="1.5" fill={snail.bodyColor} />
        <circle cx="60" cy="41" r="1.5" fill={snail.bodyColor} />
        <circle cx="35" cy="46" r="19" fill={snail.shellColor} opacity="0.95" />
        <circle cx="35" cy="46" r="19" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.2" />
        <polygon points="34,30 36,22 38,30" fill={snail.crystalMineralColor} opacity="0.9" />
        <polygon points="40,27 42,19 44,27" fill={snail.crystalMineralColor} opacity="0.8" />
      </svg>

      <div className="relative mt-2">
        <div className="text-xs font-medium" style={{ color: rc }}>{snail.rarity.toUpperCase()}</div>
        <div className="font-semibold text-foreground text-sm mt-0.5">{snail.name}</div>
        <div className="text-xs text-muted-foreground">{snail.rockType}</div>
        <div className="text-xs mt-0.5" style={{ color: snail.crystalMineralColor }}>
          {snail.crystalMineralType} crystals
        </div>
      </div>
    </motion.div>
  );
}

export default function GachaPage() {
  const { data: player } = useGetPlayer();
  const { data: rockTypes } = useGetRockTypes();
  const gachaMutation = useGachaPull();
  const queryClient = useQueryClient();
  const [results, setResults] = useState<PulledSnail[] | null>(null);
  const [pulling, setPulling] = useState(false);

  function handlePull(count: 1 | 10) {
    if (!player) return;
    const cost = count === 1 ? 100 : 900;
    if (player.gems < cost) return;

    setPulling(true);
    setResults(null);
    gachaMutation.mutate({ data: { pullCount: count } }, {
      onSuccess: (data) => {
        setResults(data.snails as PulledSnail[]);
        queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPlayerSummaryQueryKey() });
        setPulling(false);
      },
      onError: () => setPulling(false),
    });
  }

  const byRarity = {
    legendary: rockTypes?.filter(r => r.rarity === "legendary") ?? [],
    rare: rockTypes?.filter(r => r.rarity === "rare") ?? [],
    uncommon: rockTypes?.filter(r => r.rarity === "uncommon") ?? [],
    common: rockTypes?.filter(r => r.rarity === "common") ?? [],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-bold text-foreground">Discovery</h1>
        <p className="mt-2 text-sm text-muted-foreground">Unearth a new geological companion from the depths</p>
      </div>

      {/* Pull buttons */}
      <div className="mb-8 flex flex-col items-center gap-4">
        <div className="flex items-center gap-2 rounded-full bg-black/30 px-4 py-2 ring-1 ring-white/10">
          <Gem className="h-4 w-4 text-primary" />
          <span className="font-mono text-sm font-medium text-primary">{player?.gems.toLocaleString() ?? "..."} gems</span>
        </div>

        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => handlePull(1)}
            disabled={pulling || !player || player.gems < 100}
            className="group flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-foreground transition-all hover:bg-white/10 disabled:opacity-40"
          >
            <Sparkles className="h-4 w-4 text-primary" />
            1 Pull — 100 gems
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => handlePull(10)}
            disabled={pulling || !player || player.gems < 900}
            className="group flex items-center gap-2 rounded-2xl border border-primary/40 bg-primary/10 px-6 py-3 text-sm font-semibold text-primary transition-all hover:bg-primary/20 disabled:opacity-40"
          >
            <Zap className="h-4 w-4" />
            10 Pulls — 900 gems
          </motion.button>
        </div>
      </div>

      {/* Pull animation */}
      <AnimatePresence mode="wait">
        {pulling && (
          <motion.div
            key="pulling"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-16"
          >
            <motion.div
              animate={{ rotate: 360, scale: [1, 1.2, 1] }}
              transition={{ duration: 0.8, repeat: Infinity }}
              className="text-4xl"
            >
              <Gem className="h-12 w-12 text-primary" />
            </motion.div>
            <p className="mt-4 text-sm text-muted-foreground">Unearthing...</p>
          </motion.div>
        )}

        {results && !pulling && (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className={`grid gap-3 ${results.length === 1 ? "max-w-xs mx-auto" : "grid-cols-2 sm:grid-cols-5"}`}>
              {results.map((snail, i) => (
                <SnailRevealCard key={i} snail={snail} index={i} />
              ))}
            </div>
            <div className="mt-4 text-center">
              <button
                onClick={() => setResults(null)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear results
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rarity rates */}
      <div className="mt-12">
        <h2 className="font-serif text-lg font-semibold text-foreground mb-4">Rock Type Rates</h2>
        <p className="text-xs text-muted-foreground mb-5">Rates based on real geological abundance. Rarer rocks form under extreme conditions.</p>
        <div className="space-y-4">
          {(["legendary", "rare", "uncommon", "common"] as const).map(rarity => (
            <div key={rarity}>
              <div className="flex items-center gap-2 mb-2">
                {rarity === "legendary" && <Star className="h-4 w-4" style={{ color: rarityColors[rarity] }} />}
                <span className="text-sm font-semibold" style={{ color: rarityColors[rarity] }}>
                  {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({rarity === "legendary" ? "3%" : rarity === "rare" ? "12%" : rarity === "uncommon" ? "25%" : "60%"} base rate)
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {byRarity[rarity].map(rt => (
                  <div
                    key={rt.id}
                    className="rounded-lg border px-2.5 py-1 text-xs"
                    style={{
                      borderColor: `${rarityColors[rarity]}30`,
                      backgroundColor: rarityBg[rarity],
                      color: rarityColors[rarity],
                    }}
                    title={rt.description}
                  >
                    {rt.name}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
