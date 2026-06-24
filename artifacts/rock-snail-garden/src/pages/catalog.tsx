import { useState } from "react";
import { useGetRockTypes, useGetFoods } from "@workspace/api-client-react";
import { BookOpen, Star, Sparkles } from "lucide-react";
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

// Static mineral data (mirrors server gameData.ts — no codegen needed)
const MINERALS = [
  { name: "Quartz",     color: "#E8E8F8", rarity: "common",    gemsMultiplier: 1.0, growthRate: 1.00 },
  { name: "Calcite",    color: "#F5F0E0", rarity: "common",    gemsMultiplier: 0.8, growthRate: 1.00 },
  { name: "Pyrite",     color: "#C8A830", rarity: "common",    gemsMultiplier: 1.2, growthRate: 0.90 },
  { name: "Mica",       color: "#D8D0C0", rarity: "common",    gemsMultiplier: 0.9, growthRate: 1.00 },
  { name: "Feldspar",   color: "#E0C8B8", rarity: "common",    gemsMultiplier: 0.8, growthRate: 1.00 },
  { name: "Olivine",    color: "#7A9A5A", rarity: "common",    gemsMultiplier: 1.0, growthRate: 0.95 },
  { name: "Aragonite",  color: "#F8ECD8", rarity: "common",    gemsMultiplier: 0.9, growthRate: 1.00 },
  { name: "Pyroxene",   color: "#3A4830", rarity: "common",    gemsMultiplier: 0.9, growthRate: 0.95 },
  { name: "Flint",      color: "#8A8878", rarity: "common",    gemsMultiplier: 0.7, growthRate: 1.10 },
  { name: "Amethyst",   color: "#9B5FCF", rarity: "uncommon",  gemsMultiplier: 2.0, growthRate: 0.50 },
  { name: "Malachite",  color: "#3A9A5A", rarity: "uncommon",  gemsMultiplier: 1.8, growthRate: 0.55 },
  { name: "Azurite",    color: "#1A58B0", rarity: "uncommon",  gemsMultiplier: 1.9, growthRate: 0.52 },
  { name: "Agate",      color: "#C87840", rarity: "uncommon",  gemsMultiplier: 1.6, growthRate: 0.58 },
  { name: "Tourmaline", color: "#E0509A", rarity: "uncommon",  gemsMultiplier: 2.2, growthRate: 0.45 },
  { name: "Garnet",     color: "#8B2020", rarity: "uncommon",  gemsMultiplier: 2.0, growthRate: 0.50 },
  { name: "Beryl",      color: "#5AC8B0", rarity: "rare",      gemsMultiplier: 4.0, growthRate: 0.22 },
  { name: "Topaz",      color: "#E8B040", rarity: "rare",      gemsMultiplier: 4.5, growthRate: 0.20 },
  { name: "Fluorite",   color: "#40C8D8", rarity: "rare",      gemsMultiplier: 3.5, growthRate: 0.25 },
  { name: "Rhodonite",  color: "#CC6080", rarity: "rare",      gemsMultiplier: 3.8, growthRate: 0.23 },
  { name: "Diamond",    color: "#F0F8FF", rarity: "legendary", gemsMultiplier: 15.0, growthRate: 0.08 },
  { name: "Ruby",       color: "#CC1030", rarity: "legendary", gemsMultiplier: 12.0, growthRate: 0.09 },
  { name: "Sapphire",   color: "#1830B0", rarity: "legendary", gemsMultiplier: 12.0, growthRate: 0.09 },
  { name: "Benitoite",  color: "#1850E0", rarity: "legendary", gemsMultiplier: 20.0, growthRate: 0.06 },
  { name: "Alexandrite",color: "#4A8840", rarity: "legendary", gemsMultiplier: 18.0, growthRate: 0.07 },
];

function growthLabel(rate: number): string {
  const minutesPerCrystal = Math.round((1 / (rate * 3.0)) * 60);
  if (minutesPerCrystal < 60) return `~${minutesPerCrystal}min/crystal`;
  return `~${(minutesPerCrystal / 60).toFixed(1)}h/crystal`;
}

export default function CatalogPage() {
  const { data: rockTypes } = useGetRockTypes();
  const { data: foods } = useGetFoods();
  const [tab, setTab] = useState<"rocks" | "minerals" | "food">("rocks");
  const [selectedRarity, setSelectedRarity] = useState<string | null>(null);

  const filteredRocks = rockTypes?.filter(r => !selectedRarity || r.rarity === selectedRarity) ?? [];
  const filteredMinerals = MINERALS.filter(m => !selectedRarity || m.rarity === selectedRarity);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-bold text-foreground">Field Guide</h1>
        <p className="mt-2 text-sm text-muted-foreground">A naturalist's reference to your geological companions</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-1 rounded-2xl border border-white/8 bg-card/50 p-1 w-fit mx-auto">
        {(["rocks", "minerals", "food"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="rounded-xl px-5 py-2 text-sm font-medium transition-all capitalize"
            style={{
              backgroundColor: tab === t ? "rgba(255,255,255,0.1)" : "transparent",
              color: tab === t ? "white" : undefined,
            }}>
            {t === "rocks" ? "Rock Shells" : t === "minerals" ? "Crystals" : "Foods"}
          </button>
        ))}
      </div>

      {/* Rarity filter (rocks + minerals tabs) */}
      {tab !== "food" && (
        <div className="mb-6 flex gap-2 flex-wrap">
          <button onClick={() => setSelectedRarity(null)}
            className="rounded-full border px-3 py-1 text-xs font-medium transition-all"
            style={{
              borderColor: !selectedRarity ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)",
              backgroundColor: !selectedRarity ? "rgba(255,255,255,0.1)" : "transparent",
              color: !selectedRarity ? "white" : undefined,
            }}>All</button>
          {(["legendary", "rare", "uncommon", "common"] as const).map(rarity => (
            <button key={rarity} onClick={() => setSelectedRarity(selectedRarity === rarity ? null : rarity)}
              className="rounded-full border px-3 py-1 text-xs font-medium transition-all"
              style={{
                borderColor: `${rarityColors[rarity]}${selectedRarity === rarity ? "60" : "30"}`,
                backgroundColor: selectedRarity === rarity ? `${rarityColors[rarity]}15` : "transparent",
                color: rarityColors[rarity],
              }}>{rarity}</button>
          ))}
        </div>
      )}

      {/* ── Rock Shells tab ── */}
      {tab === "rocks" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRocks.map((rock, i) => {
            const r = rock as typeof rock & { shellColor?: string };
            const shellColor = r.shellColor ?? "#888";
            const rc = rarityColors[rock.rarity] ?? "#9ca3af";
            return (
              <motion.div key={rock.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="rounded-xl border p-4"
                style={{ borderColor: `${rc}25`, backgroundColor: rarityBg[rock.rarity] }}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {rock.rarity === "legendary" && <Star className="h-3.5 w-3.5" style={{ color: rc }} />}
                      <span className="font-semibold text-sm text-foreground">{rock.name}</span>
                    </div>
                    <span className="text-xs" style={{ color: rc }}>{rock.rarity} · {rock.category}</span>
                  </div>
                  {/* Actual shell color swatch */}
                  <div className="flex flex-col items-center gap-1">
                    <div className="h-9 w-9 rounded-lg border border-white/20 shadow-inner flex-shrink-0"
                      style={{ backgroundColor: shellColor }} title={shellColor} />
                    <span className="text-[9px] text-muted-foreground font-mono uppercase tracking-wide">{shellColor}</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-3">{rock.description}</p>
                <div className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/60">Grows: </span>
                  <span className="inline-flex flex-wrap gap-1 mt-0.5">
                    {rock.compatibleMinerals.map(m => {
                      const mineral = MINERALS.find(mn => mn.name === m);
                      return mineral ? (
                        <span key={m} className="inline-flex items-center gap-1">
                          <span className="h-2 w-2 rounded-full inline-block border border-white/20"
                            style={{ backgroundColor: mineral.color }} />
                          <span>{m}</span>
                        </span>
                      ) : <span key={m}>{m}</span>;
                    }).reduce<React.ReactNode[]>((acc, el, idx) => idx === 0 ? [el] : [...acc, <span key={`sep-${idx}`} className="text-muted-foreground/40">, </span>, el], [])}
                  </span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground/60">Gacha rate: </span>
                  {(rock.gachaProbability * 100).toFixed(1)}%
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* ── Crystals / Minerals tab ── */}
      {tab === "minerals" && (
        <>
          <p className="mb-4 text-xs text-muted-foreground">
            Crystal color and rarity determine how fast they grow and how many gems they yield at harvest. Rarer crystals take much longer but reward far more.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredMinerals.map((m, i) => {
              const rc = rarityColors[m.rarity];
              return (
                <motion.div key={m.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  className="rounded-xl border p-4"
                  style={{ borderColor: `${rc}25`, backgroundColor: rarityBg[m.rarity] }}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      {/* Crystal color swatch */}
                      <div className="relative h-8 w-8 flex-shrink-0 flex items-end justify-center">
                        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                          <polygon points="16,2 22,14 16,28 10,14" fill={m.color} opacity="0.95" />
                          <polygon points="16,2 22,14 16,28 10,14" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.8" />
                          <polygon points="16,2 22,14 16,14" fill="rgba(255,255,255,0.15)" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-semibold text-sm text-foreground">{m.name}</div>
                        <div className="text-xs" style={{ color: rc }}>{m.rarity}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-mono font-semibold" style={{ color: rc }}>×{m.gemsMultiplier.toFixed(1)}</div>
                      <div className="text-[10px] text-muted-foreground">gems/crystal</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-full border border-white/20" style={{ backgroundColor: m.color }} />
                      <span className="font-mono text-[10px] uppercase">{m.color}</span>
                    </span>
                    <span className="font-medium" style={{ color: `${rc}cc` }}>
                      <Sparkles className="inline h-3 w-3 mr-0.5" />{growthLabel(m.growthRate)}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      {/* ── Foods tab ── */}
      {tab === "food" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {foods?.map((food, i) => (
            <motion.div key={food.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="rounded-xl border border-white/8 bg-card p-4">
              <div className="flex items-start justify-between mb-1">
                <div className="font-semibold text-sm text-foreground">{food.name}</div>
                <div className="flex gap-2 text-xs">
                  {food.hungerRestore > 0 && <span className="text-amber-400">+{food.hungerRestore} hunger</span>}
                  {food.calciumBonus > 0 && <span className="text-purple-400">+{food.calciumBonus} Ca</span>}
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
