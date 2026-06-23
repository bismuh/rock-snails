import { useState } from "react";
import { useGetRockTypes, useGetFoods } from "@workspace/api-client-react";
import { BookOpen, Star } from "lucide-react";
import { motion } from "framer-motion";

const rarityColors: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

const rarityBg: Record<string, string> = {
  common: "rgba(156,163,175,0.06)",
  uncommon: "rgba(52,211,153,0.06)",
  rare: "rgba(96,165,250,0.08)",
  legendary: "rgba(245,158,11,0.10)",
};

export default function CatalogPage() {
  const { data: rockTypes } = useGetRockTypes();
  const { data: foods } = useGetFoods();
  const [tab, setTab] = useState<"rocks" | "food">("rocks");
  const [selectedRarity, setSelectedRarity] = useState<string | null>(null);

  const filtered = rockTypes?.filter(r => !selectedRarity || r.rarity === selectedRarity) ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-bold text-foreground">Field Guide</h1>
        <p className="mt-2 text-sm text-muted-foreground">A naturalist's reference to your geological companions and their diets</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 rounded-2xl border border-white/8 bg-card/50 p-1 w-fit mx-auto">
        {(["rocks", "food"] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="rounded-xl px-5 py-2 text-sm font-medium transition-all"
            style={{
              backgroundColor: tab === t ? "rgba(255,255,255,0.1)" : "transparent",
              color: tab === t ? "white" : undefined,
            }}
          >
            {t === "rocks" ? "Rock Shells" : "Foods"}
          </button>
        ))}
      </div>

      {tab === "rocks" && (
        <>
          {/* Rarity filter */}
          <div className="mb-6 flex gap-2 flex-wrap">
            <button
              onClick={() => setSelectedRarity(null)}
              className="rounded-full border px-3 py-1 text-xs font-medium transition-all"
              style={{
                borderColor: !selectedRarity ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)",
                backgroundColor: !selectedRarity ? "rgba(255,255,255,0.1)" : "transparent",
                color: !selectedRarity ? "white" : undefined,
              }}
            >
              All
            </button>
            {(["legendary", "rare", "uncommon", "common"] as const).map(rarity => (
              <button
                key={rarity}
                onClick={() => setSelectedRarity(selectedRarity === rarity ? null : rarity)}
                className="rounded-full border px-3 py-1 text-xs font-medium transition-all"
                style={{
                  borderColor: `${rarityColors[rarity]}${selectedRarity === rarity ? "60" : "30"}`,
                  backgroundColor: selectedRarity === rarity ? `${rarityColors[rarity]}15` : "transparent",
                  color: rarityColors[rarity],
                }}
              >
                {rarity}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((rock, i) => (
              <motion.div
                key={rock.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-xl border p-4"
                style={{
                  borderColor: `${rarityColors[rock.rarity]}25`,
                  backgroundColor: rarityBg[rock.rarity],
                }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {rock.rarity === "legendary" && <Star className="h-3.5 w-3.5" style={{ color: rarityColors[rock.rarity] }} />}
                      <span className="font-semibold text-sm text-foreground">{rock.name}</span>
                    </div>
                    <span className="text-xs" style={{ color: rarityColors[rock.rarity] }}>{rock.rarity} · {rock.category}</span>
                  </div>
                  <div
                    className="h-8 w-8 rounded-lg border border-white/10 flex-shrink-0"
                    style={{ backgroundColor: (rock as { id: string; name: string; category: string; rarity: string; gachaProbability: number; description: string; compatibleMinerals: string[] }).rarity === "rarity" ? "#888" : "#888" }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mb-3">{rock.description}</p>
                <div className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/60">Grows: </span>
                  {rock.compatibleMinerals.join(", ")}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/60">Gacha rate: </span>
                  {(rock.gachaProbability * 100).toFixed(1)}%
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {tab === "food" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {foods?.map((food, i) => (
            <motion.div
              key={food.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-xl border border-white/8 bg-card p-4"
            >
              <div className="flex items-start justify-between mb-1">
                <div className="font-semibold text-sm text-foreground">{food.name}</div>
                <div className="flex gap-2 text-xs">
                  {food.hungerRestore > 0 && (
                    <span className="text-amber-400">+{food.hungerRestore} hunger</span>
                  )}
                  {food.calciumBonus > 0 && (
                    <span className="text-purple-400">+{food.calciumBonus} Ca</span>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mb-2">{food.description}</p>
              <div className="rounded-lg bg-white/3 p-2 text-xs text-muted-foreground italic">
                <BookOpen className="h-3 w-3 inline mr-1 opacity-60" />
                {food.biologyNote}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
