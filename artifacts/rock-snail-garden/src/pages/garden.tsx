import { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSnails, useGetPlayerSummary, useGetFoods,
  useFeedSnail, useMistSnail, useInteractSnail, useHarvestSnail, useRenameSnail,
  getGetSnailsQueryKey, getGetPlayerQueryKey, getGetPlayerSummaryQueryKey,
} from "@workspace/api-client-react";
import { Droplets, Gem, Sparkles, Star, Edit2, Check, X, Leaf, Heart } from "lucide-react";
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

interface SnailPos {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: "left" | "right";
  dirTimer: number;
  wobble: number;
  wobbleDir: number;
}

const rarityColors: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

// -- Snail SVG --
function SnailSVG({
  shellColor, bodyColor, crystalColor, crystalCount, size = 72, facing, wobble,
}: {
  shellColor: string; bodyColor: string; crystalColor: string;
  crystalCount: number; size?: number; facing?: "left" | "right"; wobble?: number;
}) {
  const flip = facing === "left";
  return (
    <svg
      width={size} height={size} viewBox="0 0 80 80" fill="none"
      style={{ transform: flip ? "scaleX(-1)" : undefined, display: "block" }}
    >
      {/* Body */}
      <ellipse cx="38" cy="58" rx="22" ry="10" fill={bodyColor} opacity="0.92" />
      {/* Head */}
      <ellipse cx="60" cy="55" rx="9" ry="7" fill={bodyColor} />
      {/* Antennae — animated via CSS */}
      <g className="snail-antennae">
        <line x1="62" y1="50" x2={64 + (wobble ?? 0) * 1.5} y2={43 - Math.abs(wobble ?? 0)} stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="58" y1="49" x2={60 - (wobble ?? 0)} y2={42 - Math.abs(wobble ?? 0) * 0.5} stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx={64 + (wobble ?? 0) * 1.5} cy={43 - Math.abs(wobble ?? 0)} r="1.8" fill={bodyColor} />
        <circle cx={60 - (wobble ?? 0)} cy={42 - Math.abs(wobble ?? 0) * 0.5} r="1.8" fill={bodyColor} />
      </g>
      {/* Eye glint */}
      <circle cx={64.5 + (wobble ?? 0) * 1.5} cy={42.5 - Math.abs(wobble ?? 0)} r="0.6" fill="rgba(255,255,255,0.7)" />
      {/* Shell */}
      <circle cx="35" cy="46" r="19" fill={shellColor} opacity="0.97" />
      <circle cx="35" cy="46" r="19" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      {/* Shell spiral */}
      <path d="M35 46 Q43 37 43 46 Q43 55 35 55 Q27 55 27 46 Q27 37 35 37" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.3" />
      <circle cx="35" cy="46" r="4" fill="rgba(0,0,0,0.1)" />
      {/* Crystals */}
      {crystalCount >= 1 && <polygon points="28,29 30,20 32,29" fill={crystalColor} opacity="0.92" />}
      {crystalCount >= 2 && <polygon points="36,26 38,17 40,26" fill={crystalColor} opacity="0.85" />}
      {crystalCount >= 3 && <polygon points="44,30 46,21 48,30" fill={crystalColor} opacity="0.92" />}
      {crystalCount >= 5 && <polygon points="22,33 24,24 26,33" fill={crystalColor} opacity="0.72" />}
      {crystalCount >= 7 && <polygon points="41,23 43,14 45,23" fill={crystalColor} opacity="0.78" />}
      {crystalCount >= 10 && <polygon points="32,20 34,11 36,20" fill={crystalColor} opacity="0.98" />}
      {/* Slime foot highlight */}
      <ellipse cx="38" cy="66" rx="16" ry="3" fill={bodyColor} opacity="0.25" />
    </svg>
  );
}

// -- Terrarium logic --
const SNAIL_W = 80;
const SNAIL_H = 72;

function makeInitialPositions(count: number, W: number, H: number): SnailPos[] {
  return Array.from({ length: count }, (_, i) => ({
    x: 60 + (i * 140) % Math.max(W - SNAIL_W - 60, 200),
    y: 40 + (i * 80) % Math.max(H - SNAIL_H - 40, 120),
    vx: (Math.random() - 0.5) * 0.5,
    vy: (Math.random() - 0.5) * 0.25,
    facing: Math.random() > 0.5 ? "right" as const : "left" as const,
    dirTimer: 120 + Math.floor(Math.random() * 180),
    wobble: 0,
    wobbleDir: 1,
  }));
}

function Terrarium({
  snails,
  selectedId,
  onSelect,
}: {
  snails: Snail[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<SnailPos[]>([]);
  const [renderPositions, setRenderPositions] = useState<SnailPos[]>([]);
  const dimensionsRef = useRef({ W: 900, H: 320 });
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  // Init positions when snails load
  useEffect(() => {
    if (snails.length === 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    const W = rect?.width ?? 900;
    const H = rect?.height ?? 320;
    dimensionsRef.current = { W, H };
    posRef.current = makeInitialPositions(snails.length, W, H);
    setRenderPositions([...posRef.current]);
  }, [snails.length]);

  useEffect(() => {
    const TICK_MS = 80;

    function tick(ts: number) {
      if (ts - lastTickRef.current < TICK_MS) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      lastTickRef.current = ts;

      const { W, H } = dimensionsRef.current;
      posRef.current = posRef.current.map((pos) => {
        let { x, y, vx, vy, facing, dirTimer, wobble, wobbleDir } = pos;

        x += vx;
        y += vy;

        // Bounce off walls with padding
        const PAD = 10;
        if (x < PAD) { x = PAD; vx = Math.abs(vx) + 0.05; }
        if (x > W - SNAIL_W - PAD) { x = W - SNAIL_W - PAD; vx = -(Math.abs(vx) + 0.05); }
        if (y < PAD) { y = PAD; vy = Math.abs(vy) + 0.03; }
        if (y > H - SNAIL_H - PAD) { y = H - SNAIL_H - PAD; vy = -(Math.abs(vy) + 0.03); }

        facing = vx >= 0 ? "right" : "left";

        // Wobble antennae
        wobble += wobbleDir * 0.15;
        if (Math.abs(wobble) > 1.5) wobbleDir *= -1;

        // Change direction
        dirTimer--;
        if (dirTimer <= 0) {
          // Occasionally pause (velocity near 0)
          const pausing = Math.random() < 0.2;
          vx = pausing ? (Math.random() - 0.5) * 0.08 : (Math.random() - 0.5) * 0.55;
          vy = pausing ? (Math.random() - 0.5) * 0.04 : (Math.random() - 0.5) * 0.25;
          dirTimer = pausing ? 60 + Math.floor(Math.random() * 80) : 140 + Math.floor(Math.random() * 200);
        }

        return { x, y, vx, vy, facing, dirTimer, wobble, wobbleDir };
      });

      setRenderPositions([...posRef.current]);
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const e of entries) {
        dimensionsRef.current = { W: e.contentRect.width, H: e.contentRect.height };
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl border border-white/8"
      style={{
        height: "340px",
        background: "radial-gradient(ellipse at 50% 100%, hsl(142 40% 8%) 0%, hsl(222 47% 7%) 60%)",
      }}
    >
      {/* Ground texture */}
      <div className="absolute inset-x-0 bottom-0 h-16 rounded-b-2xl" style={{
        background: "linear-gradient(180deg, transparent 0%, hsl(142 30% 6%) 100%)",
        borderTop: "1px solid rgba(255,255,255,0.04)",
      }} />
      {/* Pebble decorations */}
      {[
        { x: "5%", size: 18, color: "#3a3a42" },
        { x: "18%", size: 12, color: "#2e3035" },
        { x: "42%", size: 22, color: "#393940" },
        { x: "67%", size: 14, color: "#2a2a32" },
        { x: "82%", size: 20, color: "#34343c" },
        { x: "91%", size: 9, color: "#3a3a42" },
      ].map((p, i) => (
        <div key={i} className="absolute bottom-4 rounded-full" style={{
          left: p.x, width: p.size, height: p.size * 0.65,
          background: p.color, opacity: 0.7,
        }} />
      ))}
      {/* Moss patches */}
      {[
        { x: "10%", w: 60, opacity: 0.25 },
        { x: "35%", w: 90, opacity: 0.18 },
        { x: "70%", w: 70, opacity: 0.22 },
      ].map((m, i) => (
        <div key={i} className="absolute bottom-3 rounded-full" style={{
          left: m.x, width: m.w, height: 8,
          background: "hsl(142 60% 25%)", opacity: m.opacity, filter: "blur(2px)",
        }} />
      ))}

      {/* Snails */}
      {snails.map((snail, i) => {
        const pos = renderPositions[i];
        if (!pos) return null;
        const isSelected = snail.id === selectedId;
        const rc = rarityColors[snail.rarity] ?? "#9ca3af";
        const speed = Math.sqrt(pos.vx * pos.vx + pos.vy * pos.vy);

        return (
          <div
            key={snail.id}
            onClick={() => onSelect(snail.id)}
            style={{
              position: "absolute",
              left: pos.x,
              top: pos.y,
              cursor: "pointer",
              zIndex: isSelected ? 20 : 10,
              transition: "left 0.08s linear, top 0.08s linear",
            }}
          >
            {/* Selection ring */}
            {isSelected && (
              <div className="absolute inset-0 rounded-full" style={{
                boxShadow: `0 0 0 3px ${rc}, 0 0 16px ${rc}60`,
                borderRadius: "50%",
                width: "100%",
                height: "100%",
              }} />
            )}
            {/* Crystal glow when ready */}
            {snail.crystalReadyToHarvest && (
              <motion.div
                animate={{ opacity: [0.3, 0.8, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute -inset-2 rounded-full"
                style={{ background: `radial-gradient(circle, ${snail.crystalMineralColor}30, transparent)` }}
              />
            )}
            {/* Name tag */}
            {isSelected && (
              <div
                className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium"
                style={{ backgroundColor: `${rc}30`, color: rc, border: `1px solid ${rc}40` }}
              >
                {snail.name}
              </div>
            )}
            {/* Sleeping zzz */}
            {snail.isAsleep && (
              <motion.div
                animate={{ y: [-2, -6], opacity: [0.8, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute -top-5 right-0 text-xs text-blue-300 font-bold"
              >
                z
              </motion.div>
            )}
            <SnailSVG
              shellColor={snail.shellColor}
              bodyColor={snail.bodyColor}
              crystalColor={snail.crystalMineralColor}
              crystalCount={snail.crystalCount}
              size={72}
              facing={pos.facing}
              wobble={speed > 0.05 ? pos.wobble : 0}
            />
          </div>
        );
      })}

      {/* Empty state */}
      {snails.length === 0 && (
        <div className="flex h-full items-center justify-center">
          <p className="text-xs text-muted-foreground">No snails yet — visit Discovery!</p>
        </div>
      )}

      {/* Tap hint */}
      {snails.length > 0 && !selectedId && (
        <div className="absolute bottom-2 right-3 text-xs text-white/20 select-none">tap a snail</div>
      )}
    </div>
  );
}

// -- Need Bar --
function NeedBar({ value, color, label }: { value: number; color: string; label: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

// -- Food Picker --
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
      initial={{ opacity: 0, scale: 0.95, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="absolute bottom-full left-0 right-0 mb-2 z-30 rounded-xl border border-white/10 bg-card/95 p-3 shadow-2xl backdrop-blur-md"
    >
      <p className="mb-2 text-xs font-medium text-muted-foreground">Choose food</p>
      <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto">
        {foods?.map(food => (
          <button
            key={food.id}
            onClick={() => handleFeed(food.id)}
            className="flex flex-col items-start rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 active:bg-white/12"
          >
            <span className="text-xs font-medium text-foreground">{food.name}</span>
            <span className="text-xs text-muted-foreground">
              +{food.hungerRestore} {food.calciumBonus > 0 ? `• +${food.calciumBonus} Ca` : ""}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// -- Care Panel --
function CarePanel({ snail }: { snail: Snail }) {
  const [showFood, setShowFood] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(snail.name);
  const [harvestFlash, setHarvestFlash] = useState(false);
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

  const rc = rarityColors[snail.rarity] ?? "#9ca3af";

  return (
    <motion.div
      key={snail.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-white/8 bg-card p-5"
    >
      <div className="flex items-start gap-4 mb-5">
        {/* Identity */}
        <div className="flex-1">
          {editing ? (
            <div className="flex items-center gap-1.5 mb-1">
              <input
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    renameMutation.mutate({ id: snail.id, data: { name: nameInput.trim() } }, {
                      onSuccess: () => { invalidate(); setEditing(false); },
                    });
                  }
                  if (e.key === "Escape") { setEditing(false); setNameInput(snail.name); }
                }}
                className="rounded bg-white/5 px-2 py-0.5 text-base font-bold text-foreground outline-none ring-1 ring-primary/50 w-full"
                maxLength={32} autoFocus
              />
              <button onClick={() => {
                renameMutation.mutate({ id: snail.id, data: { name: nameInput.trim() } }, {
                  onSuccess: () => { invalidate(); setEditing(false); },
                });
              }}><Check className="h-4 w-4 text-primary" /></button>
              <button onClick={() => { setEditing(false); setNameInput(snail.name); }}><X className="h-4 w-4 text-muted-foreground" /></button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} className="group flex items-center gap-2 mb-0.5">
              <span className="text-xl font-bold text-foreground font-serif">{snail.name}</span>
              <Edit2 className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          )}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span style={{ color: rc }} className="font-semibold">{snail.rarity}</span>
            <span>·</span>
            <span>{snail.rockType} shell</span>
            <span>·</span>
            <span style={{ color: snail.crystalMineralColor }}>
              <Sparkles className="inline h-3 w-3 mr-0.5" />{snail.crystalMineralType}
              {snail.crystalCount > 0 ? ` x${snail.crystalCount}` : " growing..."}
            </span>
          </div>
        </div>

        {/* Happiness pill */}
        <div className="flex flex-col items-center rounded-xl border border-white/8 px-3 py-2 text-center min-w-[60px]">
          <span className="text-lg font-bold font-mono" style={{ color: snail.happiness > 60 ? "#34d399" : snail.happiness > 30 ? "#f59e0b" : "#ef4444" }}>
            {Math.round(snail.happiness)}%
          </span>
          <span className="text-xs text-muted-foreground">happy</span>
        </div>
      </div>

      {/* Needs */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 mb-5">
        <NeedBar value={snail.hunger} color="#f59e0b" label="Hunger" />
        <NeedBar value={snail.thirst} color="#60a5fa" label="Humidity" />
        <NeedBar value={snail.energy} color="#a78bfa" label="Energy" />
        <NeedBar value={snail.calcium} color="#f0abfc" label="Calcium" />
      </div>

      {/* Actions */}
      <div className="relative grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="relative">
          <button
            onClick={() => setShowFood(f => !f)}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-white/10"
          >
            <Leaf className="h-4 w-4" style={{ color: "#34d399" }} /> Feed
          </button>
          <AnimatePresence>{showFood && <FoodPicker snailId={snail.id} onClose={() => setShowFood(false)} />}</AnimatePresence>
        </div>

        <button
          onClick={() => mistMutation.mutate({ id: snail.id }, { onSuccess: invalidate })}
          disabled={mistMutation.isPending}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          <Droplets className="h-4 w-4 text-blue-400" /> Mist
        </button>

        <button
          onClick={() => interactMutation.mutate({ id: snail.id }, { onSuccess: invalidate })}
          disabled={interactMutation.isPending || snail.energy < 10 || snail.isAsleep}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-white/10 disabled:opacity-40"
        >
          <Heart className="h-4 w-4 text-rose-400" /> Pet
        </button>

        <motion.button
          onClick={() => {
            if (!snail.crystalReadyToHarvest) return;
            harvestMutation.mutate({ id: snail.id }, {
              onSuccess: () => { setHarvestFlash(true); setTimeout(() => setHarvestFlash(false), 800); invalidate(); },
            });
          }}
          animate={harvestFlash ? { scale: [1, 1.15, 1], } : {}}
          transition={{ duration: 0.4 }}
          disabled={!snail.crystalReadyToHarvest || harvestMutation.isPending}
          className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all disabled:opacity-35"
          style={{
            borderColor: snail.crystalReadyToHarvest ? `${snail.crystalMineralColor}50` : "rgba(255,255,255,0.1)",
            backgroundColor: snail.crystalReadyToHarvest ? `${snail.crystalMineralColor}18` : "rgba(255,255,255,0.03)",
            color: snail.crystalReadyToHarvest ? snail.crystalMineralColor : undefined,
          }}
        >
          <Gem className="h-4 w-4" />
          {snail.crystalReadyToHarvest ? `+${snail.gemsPerHarvest}` : "Harvest"}
        </motion.button>
      </div>
    </motion.div>
  );
}

// -- Main Page --
export default function GardenPage() {
  const { data: snails, isLoading } = useGetSnails();
  const { data: summary } = useGetPlayerSummary();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const selectedSnail = snails?.find(s => s.id === selectedId) ?? snails?.[0] ?? null;

  // Auto-select first snail
  useEffect(() => {
    if (snails?.length && !selectedId) setSelectedId(snails[0].id);
  }, [snails?.length]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-5">
      {/* Stats row */}
      {summary && (
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "Snails", value: summary.totalSnails },
            { label: "Avg Happiness", value: `${summary.avgHappiness}%` },
            { label: "Ready", value: summary.crystalsReady },
            { label: "Crystals", value: summary.totalCrystalsGrown },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-white/6 bg-card/50 px-3 py-2.5 text-center">
              <div className="text-xl font-bold text-primary font-mono">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Live terrarium */}
      {isLoading ? (
        <div className="h-[340px] rounded-2xl border border-white/5 bg-card animate-pulse" />
      ) : (
        <Terrarium
          snails={(snails ?? []) as Snail[]}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
      )}

      {/* Snail tabs */}
      {(snails?.length ?? 0) > 1 && (
        <div className="flex gap-2 flex-wrap">
          {snails?.map(s => {
            const rc = rarityColors[s.rarity] ?? "#9ca3af";
            return (
              <button
                key={s.id}
                onClick={() => setSelectedId(s.id)}
                className="rounded-full border px-3 py-1 text-xs font-medium transition-all"
                style={{
                  borderColor: selectedId === s.id ? `${rc}60` : "rgba(255,255,255,0.1)",
                  backgroundColor: selectedId === s.id ? `${rc}15` : "transparent",
                  color: selectedId === s.id ? rc : undefined,
                }}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Care panel */}
      <AnimatePresence mode="wait">
        {selectedSnail && (
          <CarePanel key={selectedSnail.id} snail={selectedSnail as Snail} />
        )}
      </AnimatePresence>
    </div>
  );
}
