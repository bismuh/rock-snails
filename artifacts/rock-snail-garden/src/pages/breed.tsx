import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSnails, useBreedSnails,
  getGetSnailsQueryKey, getGetPlayerQueryKey, getGetPlayerSummaryQueryKey,
} from "@workspace/api-client-react";
import { HeartPulse, Star, Clock, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const rarityColors: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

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
  breedCooldownUntil: string | null;
}

function SnailMini({ snail, selected, onSelect, disabled }: { snail: Snail; selected: boolean; onSelect: () => void; disabled?: boolean }) {
  const rc = rarityColors[snail.rarity] ?? "#9ca3af";
  const onCooldown = snail.breedCooldownUntil && new Date(snail.breedCooldownUntil) > new Date();

  return (
    <motion.button
      whileHover={!disabled && !onCooldown ? { scale: 1.02 } : {}}
      whileTap={!disabled && !onCooldown ? { scale: 0.98 } : {}}
      onClick={() => !disabled && !onCooldown && onSelect()}
      disabled={!!onCooldown}
      className="relative flex items-center gap-3 rounded-xl border p-3 text-left transition-all w-full"
      style={{
        borderColor: selected ? `${rc}60` : "rgba(255,255,255,0.08)",
        backgroundColor: selected ? `${rc}12` : "rgba(255,255,255,0.02)",
        opacity: onCooldown ? 0.5 : 1,
      }}
    >
      {selected && (
        <div className="absolute right-2 top-2 rounded-full p-0.5" style={{ backgroundColor: rc }}>
          <Check className="h-2.5 w-2.5 text-black" />
        </div>
      )}

      <svg width="48" height="48" viewBox="0 0 80 80" fill="none">
        <ellipse cx="38" cy="58" rx="22" ry="10" fill={snail.bodyColor} opacity="0.9" />
        <ellipse cx="60" cy="55" rx="9" ry="7" fill={snail.bodyColor} />
        <line x1="62" y1="50" x2="64" y2="43" stroke={snail.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="58" y1="49" x2="60" y2="42" stroke={snail.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="64" cy="42" r="1.5" fill={snail.bodyColor} />
        <circle cx="60" cy="41" r="1.5" fill={snail.bodyColor} />
        <circle cx="35" cy="46" r="19" fill={snail.shellColor} opacity="0.95" />
        <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.2" />
        <polygon points="34,30 36,22 38,30" fill={snail.crystalMineralColor} opacity="0.9" />
      </svg>

      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm text-foreground truncate">{snail.name}</div>
        <div className="text-xs text-muted-foreground">{snail.rockType}</div>
        <div className="text-xs mt-0.5" style={{ color: rc }}>{snail.rarity}</div>
        {onCooldown && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
            <Clock className="h-3 w-3" /> Resting
          </div>
        )}
      </div>
    </motion.button>
  );
}

export default function BreedPage() {
  const { data: snails } = useGetSnails();
  const breedMutation = useBreedSnails();
  const queryClient = useQueryClient();
  const [snailAId, setSnailAId] = useState<number | null>(null);
  const [snailBId, setSnailBId] = useState<number | null>(null);
  const [offspring, setOffspring] = useState<Snail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const snailA = snails?.find(s => s.id === snailAId);
  const snailB = snails?.find(s => s.id === snailBId);

  function selectSnail(id: number) {
    if (snailAId === id) { setSnailAId(null); return; }
    if (snailBId === id) { setSnailBId(null); return; }
    if (!snailAId) { setSnailAId(id); return; }
    if (!snailBId) { setSnailBId(id); return; }
    setSnailAId(id);
    setSnailBId(null);
  }

  function handleBreed() {
    if (!snailAId || !snailBId) return;
    setError(null);
    breedMutation.mutate({ data: { snailAId, snailBId } }, {
      onSuccess: (data) => {
        setOffspring(data.offspring as Snail);
        setSnailAId(null);
        setSnailBId(null);
        queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPlayerSummaryQueryKey() });
      },
      onError: (err: Error) => {
        setError(err.message ?? "Breeding failed");
      },
    });
  }

  const canBreed = snailAId && snailBId && !breedMutation.isPending;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-bold text-foreground">Nursery</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Combine two snails to produce an offspring. Costs 50 gems. Rarer parents may yield rarer offspring.
        </p>
      </div>

      {/* Parent display */}
      <div className="mb-8 flex items-center justify-center gap-6">
        <div className="text-center">
          <div className="text-xs text-muted-foreground mb-2">Parent A</div>
          {snailA ? (
            <div className="rounded-xl border border-white/10 bg-card p-3 min-w-28 text-center">
              <svg width="48" height="48" viewBox="0 0 80 80" fill="none" className="mx-auto">
                <ellipse cx="38" cy="58" rx="22" ry="10" fill={snailA.bodyColor} opacity="0.9" />
                <ellipse cx="60" cy="55" rx="9" ry="7" fill={snailA.bodyColor} />
                <line x1="62" y1="50" x2="64" y2="43" stroke={snailA.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="64" cy="42" r="1.5" fill={snailA.bodyColor} />
                <circle cx="60" cy="41" r="1.5" fill={snailA.bodyColor} />
                <circle cx="35" cy="46" r="19" fill={snailA.shellColor} opacity="0.95" />
                <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.2" />
              </svg>
              <div className="text-xs font-medium text-foreground mt-1">{snailA.name}</div>
              <div className="text-xs text-muted-foreground">{snailA.rockType}</div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-4 min-w-28 text-center text-xs text-muted-foreground">
              Select below
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3">
          <HeartPulse className="h-6 w-6 text-rose-400 opacity-60" />
          <motion.button
            whileHover={canBreed ? { scale: 1.05 } : {}}
            whileTap={canBreed ? { scale: 0.95 } : {}}
            onClick={handleBreed}
            disabled={!canBreed}
            className="rounded-2xl px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-30"
            style={{
              background: canBreed ? "linear-gradient(135deg, #f43f5e, #ec4899)" : "rgba(255,255,255,0.05)",
              color: canBreed ? "white" : undefined,
            }}
          >
            {breedMutation.isPending ? "Breeding..." : "Breed (50 gems)"}
          </motion.button>
          {error && <p className="text-xs text-red-400 max-w-32 text-center">{error}</p>}
        </div>

        <div className="text-center">
          <div className="text-xs text-muted-foreground mb-2">Parent B</div>
          {snailB ? (
            <div className="rounded-xl border border-white/10 bg-card p-3 min-w-28 text-center">
              <svg width="48" height="48" viewBox="0 0 80 80" fill="none" className="mx-auto">
                <ellipse cx="38" cy="58" rx="22" ry="10" fill={snailB.bodyColor} opacity="0.9" />
                <ellipse cx="60" cy="55" rx="9" ry="7" fill={snailB.bodyColor} />
                <line x1="62" y1="50" x2="64" y2="43" stroke={snailB.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="64" cy="42" r="1.5" fill={snailB.bodyColor} />
                <circle cx="60" cy="41" r="1.5" fill={snailB.bodyColor} />
                <circle cx="35" cy="46" r="19" fill={snailB.shellColor} opacity="0.95" />
                <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.2" />
              </svg>
              <div className="text-xs font-medium text-foreground mt-1">{snailB.name}</div>
              <div className="text-xs text-muted-foreground">{snailB.rockType}</div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-white/10 p-4 min-w-28 text-center text-xs text-muted-foreground">
              Select below
            </div>
          )}
        </div>
      </div>

      {/* Offspring reveal */}
      <AnimatePresence>
        {offspring && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-8 rounded-2xl border border-primary/30 bg-primary/8 p-6 text-center"
          >
            <p className="text-xs font-medium text-primary mb-3">A new snail has hatched!</p>
            <svg width="80" height="80" viewBox="0 0 80 80" fill="none" className="mx-auto">
              <ellipse cx="38" cy="58" rx="22" ry="10" fill={offspring.bodyColor} opacity="0.9" />
              <ellipse cx="60" cy="55" rx="9" ry="7" fill={offspring.bodyColor} />
              <line x1="62" y1="50" x2="64" y2="43" stroke={offspring.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
              <line x1="58" y1="49" x2="60" y2="42" stroke={offspring.bodyColor} strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="64" cy="42" r="1.5" fill={offspring.bodyColor} />
              <circle cx="60" cy="41" r="1.5" fill={offspring.bodyColor} />
              <circle cx="35" cy="46" r="19" fill={offspring.shellColor} opacity="0.95" />
              <circle cx="35" cy="46" r="19" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
              <path d="M35 46 Q42 38 42 46 Q42 54 35 54 Q28 54 28 46 Q28 38 35 38" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.2" />
              <polygon points="34,30 36,22 38,30" fill={offspring.crystalMineralColor} opacity="0.9" />
            </svg>
            <div className="mt-2 font-semibold text-foreground">{offspring.name}</div>
            <div className="text-xs text-muted-foreground">{offspring.rockType} • {offspring.crystalMineralType} crystals</div>
            <div className="text-xs mt-1" style={{ color: rarityColors[offspring.rarity] }}>{offspring.rarity}</div>
            <button
              onClick={() => setOffspring(null)}
              className="mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Snail list */}
      <h2 className="font-serif text-lg font-semibold text-foreground mb-4">Select Parents</h2>
      {!snails?.length ? (
        <p className="text-sm text-muted-foreground text-center py-8">No snails yet — visit Discovery to find some!</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {snails.map(snail => (
            <SnailMini
              key={snail.id}
              snail={snail as Snail}
              selected={snailAId === snail.id || snailBId === snail.id}
              onSelect={() => selectSnail(snail.id)}
            />
          ))}
        </div>
      )}

      <div className="mt-8 rounded-xl border border-white/8 bg-card/50 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-2">Breeding notes</h3>
        <ul className="space-y-1 text-xs text-muted-foreground">
          <li>• Offspring inherits a rock type from one parent, weighted toward the rarer one</li>
          <li>• When both parents are rare or legendary, there is a 15% chance of a legendary offspring</li>
          <li>• Shell color may be a blend of both parents</li>
          <li>• Parents enter a 6-hour rest period after breeding</li>
          <li>• Breeding costs 50 gems</li>
        </ul>
      </div>
    </div>
  );
}
