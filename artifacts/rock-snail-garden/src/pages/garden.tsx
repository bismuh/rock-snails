import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSnails, useGetPlayerSummary, useGetFoods,
  useFeedSnail, useMistSnail, useInteractSnail, useHarvestSnail, useRenameSnail,
  getGetSnailsQueryKey, getGetPlayerQueryKey, getGetPlayerSummaryQueryKey,
} from "@workspace/api-client-react";
import { Droplets, Zap, Heart, Gem, Sparkles, Star, Edit2, Check, X, Leaf } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Snail {
  id: number;
  name: string;
  rockType: string;
  rarity: string;
  shellColor: string;
  bodyColor: string;
  crystalMineralType: string;
  crystalMineralColor: string;
  happiness: number;
  hunger: number;
  thirst: number;
  energy: number;
  calcium: number;
  crystalCount: number;
  crystalReadyToHarvest: boolean;
  gemsPerHarvest: number;
  isAsleep: boolean;
}

const rarityColors: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

const rarityGlow: Record<string, string> = {
  common: "rgba(156,163,175,0.15)",
  uncommon: "rgba(52,211,153,0.15)",
  rare: "rgba(96,165,250,0.2)",
  legendary: "rgba(245,158,11,0.25)",
};

function NeedBar({ value, color, label }: { value: number; color: string; label: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

function SnailSVG({ shellColor, bodyColor, crystalColor, crystalCount, size = 80 }: {
  shellColor: string;
  bodyColor: string;
  crystalColor: string;
  crystalCount: number;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      {/* Body */}
      <ellipse cx="38" cy="58" rx="22" ry="10" fill={bodyColor} opacity="0.9" />
      {/* Head */}
      <ellipse cx="60" cy="55" rx="9" ry="7" fill={bodyColor} />
      {/* Antennae */}
      <line x1="62" y1="50" x2="64" y2="43" stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="58" y1="49" x2="60" y2="42" stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="64" cy="42" r="1.5" fill={bodyColor} />
      <circle cx="60" cy="41" r="1.5" fill={bodyColor} />
      {/* Shell */}
      <circle cx="35" cy="46" r="19" fill={shellColor} opacity="0.95" />
      <circle cx="35" cy="46" r="19" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
      {/* Shell spiral */}
      <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.2" />
      {/* Crystals */}
      {crystalCount >= 1 && (
        <polygon points="30,30 32,22 34,30" fill={crystalColor} opacity="0.9" />
      )}
      {crystalCount >= 2 && (
        <polygon points="37,27 39,19 41,27" fill={crystalColor} opacity="0.85" />
      )}
      {crystalCount >= 3 && (
        <polygon points="44,31 46,23 48,31" fill={crystalColor} opacity="0.9" />
      )}
      {crystalCount >= 5 && (
        <polygon points="25,34 27,26 29,34" fill={crystalColor} opacity="0.7" />
      )}
      {crystalCount >= 7 && (
        <polygon points="42,24 43,17 45,24" fill={crystalColor} opacity="0.75" />
      )}
      {crystalCount >= 10 && (
        <polygon points="33,21 35,13 37,21" fill={crystalColor} opacity="0.95" />
      )}
    </svg>
  );
}

function FoodPicker({ snailId, onClose }: { snailId: number; onClose: () => void }) {
  const { data: foods } = useGetFoods();
  const feedMutation = useFeedSnail();
  const queryClient = useQueryClient();

  function handleFeed(foodId: number) {
    feedMutation.mutate({ id: snailId, data: { foodId } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPlayerSummaryQueryKey() });
        onClose();
      },
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="absolute bottom-full left-0 right-0 mb-2 z-20 rounded-xl border border-white/10 bg-card/95 p-3 shadow-xl backdrop-blur-md"
    >
      <p className="mb-2 text-xs font-medium text-muted-foreground">Choose food:</p>
      <div className="grid grid-cols-2 gap-1 max-h-48 overflow-y-auto">
        {foods?.map(food => (
          <button
            key={food.id}
            onClick={() => handleFeed(food.id)}
            className="flex flex-col items-start rounded-lg p-2 text-left transition-colors hover:bg-white/5 active:bg-white/10"
          >
            <span className="text-xs font-medium text-foreground">{food.name}</span>
            <span className="text-xs text-muted-foreground">
              +{food.hungerRestore} hunger {food.calciumBonus > 0 ? `+${food.calciumBonus} Ca` : ""}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

function SnailCard({ snail }: { snail: Snail }) {
  const [showFood, setShowFood] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(snail.name);
  const [harvestAnim, setHarvestAnim] = useState(false);
  const queryClient = useQueryClient();

  const mistMutation = useMistSnail();
  const interactMutation = useInteractSnail();
  const harvestMutation = useHarvestSnail();
  const renameMutation = useRenameSnail();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPlayerSummaryQueryKey() });
  }

  function handleMist() {
    mistMutation.mutate({ id: snail.id }, { onSuccess: invalidate });
  }

  function handleInteract() {
    interactMutation.mutate({ id: snail.id }, { onSuccess: invalidate });
  }

  function handleHarvest() {
    harvestMutation.mutate({ id: snail.id }, {
      onSuccess: () => {
        setHarvestAnim(true);
        setTimeout(() => setHarvestAnim(false), 1200);
        invalidate();
      },
    });
  }

  function handleRename() {
    if (nameInput.trim() && nameInput !== snail.name) {
      renameMutation.mutate({ id: snail.id, data: { name: nameInput.trim() } }, {
        onSuccess: () => { invalidate(); setEditing(false); },
      });
    } else {
      setEditing(false);
      setNameInput(snail.name);
    }
  }

  const rc = rarityColors[snail.rarity] ?? "#9ca3af";
  const rg = rarityGlow[snail.rarity] ?? "transparent";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative rounded-2xl border border-white/8 bg-card p-4 shadow-lg transition-shadow hover:shadow-xl"
      style={{ boxShadow: snail.crystalReadyToHarvest ? `0 0 20px ${rg}, 0 0 0 1px rgba(255,255,255,0.06)` : undefined }}
    >
      {/* Rarity badge */}
      <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium" style={{ backgroundColor: `${rc}20`, color: rc }}>
        {snail.rarity === "legendary" && <Star className="h-3 w-3" />}
        {snail.rarity}
      </div>

      {/* Crystal ready indicator */}
      <AnimatePresence>
        {snail.crystalReadyToHarvest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute -top-1 -left-1 h-3 w-3 rounded-full"
            style={{ backgroundColor: snail.crystalMineralColor }}
          />
        )}
      </AnimatePresence>

      {/* Snail visual */}
      <div className="flex items-center gap-4 mb-4">
        <div className="relative">
          <motion.div
            animate={harvestAnim ? { scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] } : {}}
            transition={{ duration: 0.5 }}
          >
            <SnailSVG
              shellColor={snail.shellColor}
              bodyColor={snail.bodyColor}
              crystalColor={snail.crystalMineralColor}
              crystalCount={snail.crystalCount}
            />
          </motion.div>
          {harvestAnim && (
            <motion.div
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -30, scale: 1.5 }}
              transition={{ duration: 1 }}
              className="absolute top-0 left-1/2 -translate-x-1/2 text-xs font-bold"
              style={{ color: snail.crystalMineralColor }}
            >
              +{snail.gemsPerHarvest}
            </motion.div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* Name */}
          {editing ? (
            <div className="flex items-center gap-1 mb-1">
              <input
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") { setEditing(false); setNameInput(snail.name); } }}
                className="flex-1 rounded bg-white/5 px-2 py-0.5 text-sm font-semibold text-foreground outline-none ring-1 ring-primary/50"
                maxLength={32}
                autoFocus
              />
              <button onClick={handleRename} className="text-primary hover:text-primary/80"><Check className="h-3.5 w-3.5" /></button>
              <button onClick={() => { setEditing(false); setNameInput(snail.name); }} className="text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} className="group flex items-center gap-1.5 mb-1">
              <span className="font-semibold text-foreground text-sm truncate">{snail.name}</span>
              <Edit2 className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          )}
          <div className="text-xs text-muted-foreground">{snail.rockType} shell</div>
          <div className="text-xs flex items-center gap-1 mt-0.5" style={{ color: snail.crystalMineralColor }}>
            <Sparkles className="h-3 w-3" />
            {snail.crystalMineralType} {snail.crystalCount > 0 ? `x${snail.crystalCount}` : "growing..."}
          </div>
        </div>
      </div>

      {/* Needs */}
      <div className="space-y-2 mb-4">
        <NeedBar value={snail.hunger} color="#f59e0b" label="Hunger" />
        <NeedBar value={snail.thirst} color="#60a5fa" label="Humidity" />
        <NeedBar value={snail.energy} color="#a78bfa" label="Energy" />
        <NeedBar value={snail.calcium} color="#f0abfc" label="Calcium" />
        <NeedBar value={snail.happiness} color="#34d399" label="Happiness" />
      </div>

      {/* Actions */}
      <div className="relative grid grid-cols-2 gap-2">
        <div className="relative col-span-1">
          <button
            onClick={() => setShowFood(f => !f)}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-white/10"
          >
            <Leaf className="h-3.5 w-3.5 text-secondary" />
            Feed
          </button>
          <AnimatePresence>
            {showFood && <FoodPicker snailId={snail.id} onClose={() => setShowFood(false)} />}
          </AnimatePresence>
        </div>

        <button
          onClick={handleMist}
          disabled={mistMutation.isPending}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          <Droplets className="h-3.5 w-3.5 text-blue-400" />
          Mist
        </button>

        <button
          onClick={handleInteract}
          disabled={interactMutation.isPending || snail.energy < 10 || snail.isAsleep}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          <Heart className="h-3.5 w-3.5 text-rose-400" />
          Gently pet
        </button>

        <button
          onClick={handleHarvest}
          disabled={!snail.crystalReadyToHarvest || harvestMutation.isPending}
          className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-all disabled:opacity-40"
          style={{
            borderColor: snail.crystalReadyToHarvest ? `${snail.crystalMineralColor}60` : undefined,
            backgroundColor: snail.crystalReadyToHarvest ? `${snail.crystalMineralColor}15` : "rgba(255,255,255,0.03)",
            color: snail.crystalReadyToHarvest ? snail.crystalMineralColor : undefined,
          }}
        >
          <Gem className="h-3.5 w-3.5" />
          Harvest {snail.crystalReadyToHarvest ? `(+${snail.gemsPerHarvest})` : ""}
        </button>
      </div>
    </motion.div>
  );
}

export default function GardenPage() {
  const { data: snails, isLoading } = useGetSnails();
  const { data: summary } = useGetPlayerSummary();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Summary bar */}
      {summary && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {[
            { label: "Snails", value: summary.totalSnails },
            { label: "Avg Happiness", value: `${summary.avgHappiness}%` },
            { label: "Ready to Harvest", value: summary.crystalsReady },
            { label: "Crystals Grown", value: summary.totalCrystalsGrown },
          ].map(stat => (
            <div key={stat.label} className="rounded-xl border border-white/8 bg-card px-4 py-3 text-center">
              <div className="text-2xl font-bold text-primary font-mono">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      )}

      <div className="mb-6">
        <h1 className="font-serif text-2xl font-bold text-foreground">Your Garden</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {snails?.length ? `${snails.length} snail${snails.length !== 1 ? "s" : ""} resting here` : "Your terrarium is quiet..."}
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-72 rounded-2xl border border-white/5 bg-card animate-pulse" />
          ))}
        </div>
      ) : snails?.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 py-24 text-center">
          <div className="text-5xl mb-4">
            <svg width="64" height="64" viewBox="0 0 80 80" fill="none">
              <circle cx="35" cy="46" r="19" fill="#2a2a3a" opacity="0.7" />
              <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.2" />
            </svg>
          </div>
          <p className="text-muted-foreground text-sm mb-2">No snails yet</p>
          <p className="text-xs text-muted-foreground">Visit the Discovery tab to find your first snail</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {snails?.map((snail, i) => (
            <motion.div
              key={snail.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <SnailCard snail={snail as Snail} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
