import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetSnails, useGetPlayerSummary, useGetPlayer, useGetFoods,
  useFeedSnail, useMistSnail, useInteractSnail, useHarvestSnail, useRenameSnail, useSellSnail,
  getGetSnailsQueryKey, getGetPlayerQueryKey, getGetPlayerSummaryQueryKey,
} from "@workspace/api-client-react";
import { Droplets, Gem, Sparkles, Edit2, Check, X, Leaf, Heart, TrendingUp, AlertCircle, ShoppingBag, Plus } from "lucide-react";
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
  mineralRarity: string;
  mineralGemsMultiplier: number;
  happiness: number;
  hunger: number;
  thirst: number;
  energy: number;
  calcium: number;
  crystalCount: number;
  crystalProgress: number;
  crystalReadyToHarvest: boolean;
  gemsPerHarvest: number;
  sellValue: number;
  isAsleep: boolean;
  isListed: boolean;
}

const RARITY_COLORS: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

// ── Snail SVG ──────────────────────────────────────────────────────────────

function CrystalShape({ x, y, size, color, opacity }: { x: number; y: number; size: number; color: string; opacity: number }) {
  const h = size * 3;
  return <polygon points={`${x},${y + h} ${x - size},${y} ${x + size},${y}`} fill={color} opacity={opacity} />;
}

function SnailSVG({ shellColor, bodyColor, crystalColor, crystalCount, crystalProgress, size = 72, facing, wobble }: {
  shellColor: string; bodyColor: string; crystalColor: string;
  crystalCount: number; crystalProgress: number;
  size?: number; facing?: "left" | "right"; wobble?: number;
}) {
  const flip = facing === "left";
  const growingSize = 4 + crystalProgress * 5;
  const showGrowing = crystalCount < 10;

  const crystalPositions = [
    { x: 30, y: 29 }, { x: 38, y: 26 }, { x: 46, y: 30 },
    { x: 23, y: 33 }, { x: 42, y: 22 }, { x: 34, y: 20 },
    { x: 26, y: 25 }, { x: 50, y: 26 }, { x: 18, y: 30 }, { x: 54, y: 33 },
  ];

  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none"
      style={{ transform: flip ? "scaleX(-1)" : undefined, display: "block" }}>
      {/* Grown crystals — drawn under shell */}
      {crystalPositions.slice(0, crystalCount).map((pos, i) => (
        <CrystalShape key={i} x={pos.x} y={pos.y} size={4 + i * 0.3} color={crystalColor} opacity={0.88} />
      ))}
      {/* Growing crystal — pulses */}
      {showGrowing && crystalProgress > 0.05 && (
        <g style={{ animation: "crystalPulse 1.6s ease-in-out infinite" }}>
          <CrystalShape
            x={crystalPositions[Math.min(crystalCount, 9)].x}
            y={crystalPositions[Math.min(crystalCount, 9)].y + (8 - growingSize * 0.8)}
            size={growingSize * 0.5} color={crystalColor}
            opacity={0.35 + crystalProgress * 0.45}
          />
        </g>
      )}
      {/* Body */}
      <ellipse cx="38" cy="58" rx="22" ry="10" fill={bodyColor} opacity="0.92" />
      <ellipse cx="60" cy="55" rx="9" ry="7" fill={bodyColor} />
      {/* Antennae */}
      <line x1="62" y1="50" x2={64 + (wobble ?? 0) * 1.5} y2={43 - Math.abs(wobble ?? 0)} stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="58" y1="49" x2={60 - (wobble ?? 0)} y2={42 - Math.abs(wobble ?? 0) * 0.5} stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx={64 + (wobble ?? 0) * 1.5} cy={43 - Math.abs(wobble ?? 0)} r="1.8" fill={bodyColor} />
      <circle cx={60 - (wobble ?? 0)} cy={42 - Math.abs(wobble ?? 0) * 0.5} r="1.8" fill={bodyColor} />
      <circle cx={64.5 + (wobble ?? 0) * 1.5} cy={42.5 - Math.abs(wobble ?? 0)} r="0.6" fill="rgba(255,255,255,0.7)" />
      {/* Shell */}
      <circle cx="35" cy="46" r="19" fill={shellColor} opacity="0.97" />
      <circle cx="35" cy="46" r="19" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <path d="M35 46 Q43 37 43 46 Q43 55 35 55 Q27 55 27 46 Q27 37 35 37" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.3" />
      <circle cx="35" cy="46" r="4" fill="rgba(0,0,0,0.1)" />
      {/* Slime foot */}
      <ellipse cx="38" cy="66" rx="16" ry="3" fill={bodyColor} opacity="0.25" />
    </svg>
  );
}

// ── Need indicators ────────────────────────────────────────────────────────

function NeedIndicators({ snail }: { snail: Snail }) {
  const needs: { icon: string; color: string; label: string }[] = [];
  if (snail.hunger < 35) needs.push({ icon: "🍂", color: "#f59e0b", label: "Hungry" });
  if (snail.thirst < 35) needs.push({ icon: "💧", color: "#60a5fa", label: "Dry" });
  if (snail.energy < 20 && !snail.isAsleep) needs.push({ icon: "😴", color: "#a78bfa", label: "Tired" });
  if (snail.calcium < 25) needs.push({ icon: "🐚", color: "#f0abfc", label: "Low calcium" });
  if (needs.length === 0) return null;
  return (
    <div className="absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-1">
      {needs.map((n, i) => (
        <motion.div key={n.label}
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }}
          title={n.label}
          className="rounded-full px-1 py-0.5 text-sm shadow-md"
          style={{ backgroundColor: `${n.color}25`, border: `1px solid ${n.color}50` }}>
          {n.icon}
        </motion.div>
      ))}
    </div>
  );
}

// ── Terrarium ──────────────────────────────────────────────────────────────

interface SnailPos {
  x: number; y: number; vx: number; vy: number;
  facing: "left" | "right"; dirTimer: number;
  wobble: number; wobbleDir: number;
}

const SNAIL_W = 80;
const SNAIL_H = 72;

function makeInitialPositions(count: number, W: number, H: number): SnailPos[] {
  return Array.from({ length: count }, (_, i) => ({
    x: 60 + (i * 150) % Math.max(W - SNAIL_W - 60, 200),
    y: 40 + (i * 90) % Math.max(H - SNAIL_H - 40, 100),
    vx: (Math.random() - 0.5) * 0.5,
    vy: (Math.random() - 0.5) * 0.25,
    facing: Math.random() > 0.5 ? "right" as const : "left" as const,
    dirTimer: 120 + Math.floor(Math.random() * 180),
    wobble: 0, wobbleDir: 1,
  }));
}

function Terrarium({ snails, selectedId, onSelect }: {
  snails: Snail[]; selectedId: number | null; onSelect: (id: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<SnailPos[]>([]);
  const [renderPositions, setRenderPositions] = useState<SnailPos[]>([]);
  const dimensionsRef = useRef({ W: 900, H: 340 });
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    if (snails.length === 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    const W = rect?.width ?? 900;
    const H = rect?.height ?? 340;
    dimensionsRef.current = { W, H };
    if (posRef.current.length !== snails.length) {
      posRef.current = makeInitialPositions(snails.length, W, H);
      setRenderPositions([...posRef.current]);
    }
  }, [snails.length]);

  useEffect(() => {
    const TICK_MS = 80;
    function tick(ts: number) {
      if (ts - lastTickRef.current < TICK_MS) { rafRef.current = requestAnimationFrame(tick); return; }
      lastTickRef.current = ts;
      const { W, H } = dimensionsRef.current;
      posRef.current = posRef.current.map(pos => {
        let { x, y, vx, vy, facing, dirTimer, wobble, wobbleDir } = pos;
        x += vx; y += vy;
        const PAD = 10;
        if (x < PAD) { x = PAD; vx = Math.abs(vx) + 0.05; }
        if (x > W - SNAIL_W - PAD) { x = W - SNAIL_W - PAD; vx = -(Math.abs(vx) + 0.05); }
        if (y < PAD) { y = PAD; vy = Math.abs(vy) + 0.03; }
        if (y > H - SNAIL_H - PAD) { y = H - SNAIL_H - PAD; vy = -(Math.abs(vy) + 0.03); }
        facing = vx >= 0 ? "right" : "left";
        wobble += wobbleDir * 0.15;
        if (Math.abs(wobble) > 1.5) wobbleDir *= -1;
        dirTimer--;
        if (dirTimer <= 0) {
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

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      for (const e of entries) dimensionsRef.current = { W: e.contentRect.width, H: e.contentRect.height };
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden rounded-2xl border border-white/8"
      style={{ height: "340px", background: "radial-gradient(ellipse at 50% 100%, hsl(142 40% 8%) 0%, hsl(222 47% 7%) 60%)" }}>
      <style>{`@keyframes crystalPulse { 0%,100%{opacity:.45} 50%{opacity:1} }`}</style>
      {/* Ground */}
      <div className="absolute inset-x-0 bottom-0 h-16 rounded-b-2xl"
        style={{ background: "linear-gradient(180deg,transparent 0%,hsl(142 30% 6%) 100%)", borderTop: "1px solid rgba(255,255,255,0.04)" }} />
      {[{ x: "5%", s: 18, c: "#3a3a42" }, { x: "18%", s: 12, c: "#2e3035" }, { x: "42%", s: 22, c: "#393940" }, { x: "67%", s: 14, c: "#2a2a32" }, { x: "82%", s: 20, c: "#34343c" }, { x: "91%", s: 9, c: "#3a3a42" }].map((p, i) => (
        <div key={i} className="absolute bottom-4 rounded-full" style={{ left: p.x, width: p.s, height: p.s * 0.65, background: p.c, opacity: 0.7 }} />
      ))}
      {[{ x: "10%", w: 60 }, { x: "35%", w: 90 }, { x: "70%", w: 70 }].map((m, i) => (
        <div key={i} className="absolute bottom-3 rounded-full" style={{ left: m.x, width: m.w, height: 8, background: "hsl(142 60% 25%)", opacity: 0.2, filter: "blur(2px)" }} />
      ))}

      {snails.map((snail, i) => {
        const pos = renderPositions[i];
        if (!pos) return null;
        const isSelected = snail.id === selectedId;
        const rc = RARITY_COLORS[snail.rarity] ?? "#9ca3af";
        const speed = Math.sqrt(pos.vx * pos.vx + pos.vy * pos.vy);
        const hasNeeds = snail.hunger < 35 || snail.thirst < 35 || (snail.energy < 20 && !snail.isAsleep) || snail.calcium < 25;

        return (
          <div key={snail.id} onClick={() => onSelect(snail.id)}
            style={{
              position: "absolute", left: pos.x, top: pos.y,
              cursor: "pointer", zIndex: isSelected ? 20 : 10,
              transition: "left 0.08s linear, top 0.08s linear",
            }}>
            {/* Selection ring */}
            {isSelected && (
              <div className="absolute inset-0" style={{ boxShadow: `0 0 0 3px ${rc}, 0 0 16px ${rc}50`, borderRadius: "50%", width: "100%", height: "100%" }} />
            )}
            {/* Crystal-ready glow */}
            {snail.crystalReadyToHarvest && (
              <motion.div animate={{ opacity: [0.2, 0.7, 0.2], scale: [1, 1.05, 1] }} transition={{ duration: 2, repeat: Infinity }}
                className="absolute -inset-3 rounded-full"
                style={{ background: `radial-gradient(circle, ${snail.crystalMineralColor}35, transparent)` }} />
            )}
            {/* Name tag on select */}
            {isSelected && (
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium"
                style={{ backgroundColor: `${rc}30`, color: rc, border: `1px solid ${rc}40` }}>
                {snail.name}
              </div>
            )}
            {/* Need indicators — shown when snail has needs and is NOT selected (selection collapses into name tag) */}
            {!isSelected && hasNeeds && <NeedIndicators snail={snail} />}
            {/* Sleeping zzz */}
            {snail.isAsleep && (
              <motion.div animate={{ y: [-2, -6], opacity: [0.8, 0] }} transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute -top-5 right-0 text-xs text-blue-300 font-bold">z</motion.div>
            )}
            <SnailSVG shellColor={snail.shellColor} bodyColor={snail.bodyColor}
              crystalColor={snail.crystalMineralColor}
              crystalCount={snail.crystalCount} crystalProgress={snail.crystalProgress}
              size={72} facing={pos.facing} wobble={speed > 0.05 ? pos.wobble : 0} />
          </div>
        );
      })}
      {snails.length === 0 && (
        <div className="flex h-full items-center justify-center">
          <p className="text-xs text-muted-foreground">No snails — visit Discovery!</p>
        </div>
      )}
      {snails.length > 0 && !selectedId && (
        <div className="absolute bottom-2 right-3 text-xs text-white/20 select-none">tap a snail</div>
      )}
    </div>
  );
}

// ── NeedBar ────────────────────────────────────────────────────────────────

function NeedBar({ value, color, label }: { value: number; color: string; label: string }) {
  const low = value < 35;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className={low ? "font-semibold" : "text-muted-foreground"} style={low ? { color } : undefined}>
          {label}{low ? " !" : ""}
        </span>
        <span className="text-muted-foreground font-mono">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div className="h-full rounded-full" style={{ backgroundColor: color }}
          animate={{ width: `${value}%` }} transition={{ duration: 0.5, ease: "easeOut" }} />
      </div>
    </div>
  );
}

// ── Food Picker ────────────────────────────────────────────────────────────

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
    <motion.div initial={{ opacity: 0, scale: 0.95, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className="absolute bottom-full left-0 right-0 mb-2 z-30 rounded-xl border border-white/10 bg-card/95 p-3 shadow-2xl backdrop-blur-md">
      <p className="mb-2 text-xs font-medium text-muted-foreground">Choose food</p>
      <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto">
        {foods?.map(food => (
          <button key={food.id} onClick={() => handleFeed(food.id)}
            className="flex flex-col items-start rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8">
            <span className="text-xs font-medium text-foreground">{food.name}</span>
            <span className="text-xs text-muted-foreground">+{food.hungerRestore}{food.calciumBonus > 0 ? ` · +${food.calciumBonus}Ca` : ""}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

// ── Sell Confirm ───────────────────────────────────────────────────────────

const MINERAL_BASE: Record<string, number> = { common: 5, uncommon: 20, rare: 60, legendary: 180 };

function SellConfirm({ snail, onConfirm, onCancel }: { snail: Snail; onConfirm: () => void; onCancel: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <motion.div initial={{ scale: 0.92, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92 }}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-card p-6 shadow-2xl mx-4">
        <div className="mb-3 flex items-center gap-2 text-amber-400">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span className="font-bold">Sell {snail.name}?</span>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          This permanently removes <strong className="text-foreground">{snail.name}</strong> for{" "}
          <strong className="text-primary">{snail.sellValue} gems</strong>. Cannot be undone.
        </p>
        <div className="mb-4 rounded-xl border border-white/6 bg-white/3 p-3 text-xs text-muted-foreground space-y-1">
          <div className="flex justify-between">
            <span>Rock rarity ({snail.rarity})</span>
            <span style={{ color: RARITY_COLORS[snail.rarity] }}>+{snail.sellValue - (MINERAL_BASE[snail.mineralRarity] ?? 5)} gems</span>
          </div>
          <div className="flex justify-between">
            <span>Mineral ({snail.mineralRarity} {snail.crystalMineralType})</span>
            <span style={{ color: RARITY_COLORS[snail.mineralRarity] }}>+{MINERAL_BASE[snail.mineralRarity] ?? 5} gems</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-xl border border-white/10 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 rounded-xl bg-amber-500/20 py-2 text-sm font-semibold text-amber-400 border border-amber-500/30 hover:bg-amber-500/30 transition-colors">
            Sell for {snail.sellValue} <Gem className="inline h-3.5 w-3.5 ml-0.5" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Care Panel ─────────────────────────────────────────────────────────────

function CarePanel({ snail, foodSupplies, mistSupplies, onSold }: {
  snail: Snail; foodSupplies: number; mistSupplies: number; onSold: () => void;
}) {
  const [showFood, setShowFood] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(snail.name);
  const [harvestFlash, setHarvestFlash] = useState(false);
  const [showSellConfirm, setShowSellConfirm] = useState(false);
  const [buyingSupply, setBuyingSupply] = useState(false);
  const queryClient = useQueryClient();

  const mistMutation = useMistSnail();
  const interactMutation = useInteractSnail();
  const harvestMutation = useHarvestSnail();
  const renameMutation = useRenameSnail();
  const sellMutation = useSellSnail();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPlayerSummaryQueryKey() });
  }

  function handleSell() {
    sellMutation.mutate({ id: snail.id }, { onSuccess: () => { invalidate(); setShowSellConfirm(false); onSold(); } });
  }

  async function buySupplies(type: "food" | "mist", amount: 5 | 10) {
    setBuyingSupply(true);
    try {
      await fetch("/api/player/buy-supplies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, amount }),
      });
      invalidate();
    } finally {
      setBuyingSupply(false);
    }
  }

  const rc = RARITY_COLORS[snail.rarity] ?? "#9ca3af";
  const mc = RARITY_COLORS[snail.mineralRarity] ?? "#9ca3af";

  return (
    <>
      <motion.div key={snail.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.25 }} className="rounded-2xl border border-white/8 bg-card p-5">

        {/* Identity */}
        <div className="flex items-start gap-4 mb-4">
          <div className="flex-1">
            {editing ? (
              <div className="flex items-center gap-1.5 mb-1">
                <input value={nameInput} onChange={e => setNameInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") renameMutation.mutate({ id: snail.id, data: { name: nameInput.trim() } }, { onSuccess: () => { invalidate(); setEditing(false); } });
                    if (e.key === "Escape") { setEditing(false); setNameInput(snail.name); }
                  }}
                  className="rounded bg-white/5 px-2 py-0.5 text-base font-bold text-foreground outline-none ring-1 ring-primary/50 w-full"
                  maxLength={32} autoFocus />
                <button onClick={() => renameMutation.mutate({ id: snail.id, data: { name: nameInput.trim() } }, { onSuccess: () => { invalidate(); setEditing(false); } })}><Check className="h-4 w-4 text-primary" /></button>
                <button onClick={() => { setEditing(false); setNameInput(snail.name); }}><X className="h-4 w-4 text-muted-foreground" /></button>
              </div>
            ) : (
              <button onClick={() => setEditing(true)} className="group flex items-center gap-2 mb-0.5">
                <span className="text-xl font-bold text-foreground font-serif">{snail.name}</span>
                <Edit2 className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span style={{ color: rc }} className="font-semibold">{snail.rarity}</span>
              <span className="text-muted-foreground">· {snail.rockType}</span>
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                style={{ backgroundColor: `${mc}18`, color: mc, border: `1px solid ${mc}35` }}>
                <Sparkles className="h-3 w-3" />
                {snail.crystalMineralType} <span className="opacity-70 font-normal">({snail.mineralRarity})</span>
              </span>
              <span className="text-muted-foreground">×{snail.mineralGemsMultiplier?.toFixed(1) ?? "1.0"}</span>
            </div>
          </div>
          <div className="flex flex-col items-center rounded-xl border border-white/8 px-3 py-2 text-center min-w-[60px]">
            <span className="text-lg font-bold font-mono"
              style={{ color: snail.happiness > 60 ? "#34d399" : snail.happiness > 30 ? "#f59e0b" : "#ef4444" }}>
              {Math.round(snail.happiness)}%
            </span>
            <span className="text-xs text-muted-foreground">happy</span>
          </div>
        </div>

        {/* Crystal progress */}
        <div className="mb-4 rounded-xl border border-white/6 bg-white/3 p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: mc }}>
              <Sparkles className="h-3.5 w-3.5" />
              {snail.crystalCount > 0 ? `${snail.crystalCount} crystal${snail.crystalCount !== 1 ? "s" : ""} grown` : "Growing first crystal…"}
            </div>
            {snail.crystalReadyToHarvest
              ? <span className="text-xs font-semibold text-primary animate-pulse">✦ Ready to harvest!</span>
              : <span className="text-xs text-muted-foreground font-mono">{Math.round(snail.crystalProgress * 100)}%</span>}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
            <motion.div className="h-full rounded-full" style={{ backgroundColor: mc }}
              animate={{ width: snail.crystalReadyToHarvest ? "100%" : `${Math.round(snail.crystalProgress * 100)}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {snail.crystalReadyToHarvest
              ? `Harvest for ~${snail.gemsPerHarvest} gems (${snail.mineralRarity} ${snail.crystalMineralType})`
              : `${snail.mineralRarity} crystals grow slowly · happiness speeds it up`}
          </p>
        </div>

        {/* Needs */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 mb-4">
          <NeedBar value={snail.hunger} color="#f59e0b" label="Hunger" />
          <NeedBar value={snail.thirst} color="#60a5fa" label="Humidity" />
          <NeedBar value={snail.energy} color="#a78bfa" label="Energy" />
          <NeedBar value={snail.calcium} color="#f0abfc" label="Calcium" />
        </div>

        {/* Supplies row */}
        <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/6 bg-white/2 px-3 py-2">
          <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <div className="flex flex-1 items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <Leaf className="h-3 w-3 text-emerald-400" />
              <span className={foodSupplies < 3 ? "text-amber-400 font-semibold" : "text-muted-foreground"}>
                Food: {foodSupplies}
              </span>
              <button onClick={() => buySupplies("food", 5)} disabled={buyingSupply}
                className="ml-0.5 flex items-center gap-0.5 rounded-md border border-white/8 bg-white/4 px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors disabled:opacity-40"
                title="Buy 5 food for 15 gems">
                <Plus className="h-2.5 w-2.5" />5 · 15💎
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <Droplets className="h-3 w-3 text-blue-400" />
              <span className={mistSupplies < 3 ? "text-amber-400 font-semibold" : "text-muted-foreground"}>
                Mist: {mistSupplies}
              </span>
              <button onClick={() => buySupplies("mist", 5)} disabled={buyingSupply}
                className="ml-0.5 flex items-center gap-0.5 rounded-md border border-white/8 bg-white/4 px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors disabled:opacity-40"
                title="Buy 5 mist for 10 gems">
                <Plus className="h-2.5 w-2.5" />5 · 10💎
              </button>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="relative grid grid-cols-2 gap-2 sm:grid-cols-5">
          <div className="relative">
            <button onClick={() => setShowFood(f => !f)} disabled={foodSupplies <= 0}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-white/10 transition-colors disabled:opacity-35"
              title={foodSupplies <= 0 ? "Out of food! Buy more above." : undefined}>
              <Leaf className="h-4 w-4" style={{ color: "#34d399" }} />
              Feed{foodSupplies <= 0 ? " (empty)" : ""}
            </button>
            <AnimatePresence>{showFood && <FoodPicker snailId={snail.id} onClose={() => setShowFood(false)} />}</AnimatePresence>
          </div>
          <button onClick={() => mistMutation.mutate({ id: snail.id }, { onSuccess: invalidate })}
            disabled={mistMutation.isPending || mistSupplies <= 0}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-white/10 transition-colors disabled:opacity-35"
            title={mistSupplies <= 0 ? "Out of mist! Buy more above." : undefined}>
            <Droplets className="h-4 w-4 text-blue-400" />
            Mist{mistSupplies <= 0 ? " (empty)" : ""}
          </button>
          <button onClick={() => interactMutation.mutate({ id: snail.id }, { onSuccess: invalidate })}
            disabled={interactMutation.isPending || snail.energy < 10 || snail.isAsleep}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-foreground hover:bg-white/10 transition-colors disabled:opacity-40">
            <Heart className="h-4 w-4 text-rose-400" /> Pet
          </button>
          <motion.button
            onClick={() => {
              if (!snail.crystalReadyToHarvest) return;
              harvestMutation.mutate({ id: snail.id }, {
                onSuccess: () => { setHarvestFlash(true); setTimeout(() => setHarvestFlash(false), 800); invalidate(); },
              });
            }}
            animate={harvestFlash ? { scale: [1, 1.15, 1] } : {}}
            transition={{ duration: 0.4 }}
            disabled={!snail.crystalReadyToHarvest || harvestMutation.isPending}
            className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all disabled:opacity-35"
            style={{
              borderColor: snail.crystalReadyToHarvest ? `${mc}50` : "rgba(255,255,255,0.1)",
              backgroundColor: snail.crystalReadyToHarvest ? `${mc}18` : "rgba(255,255,255,0.03)",
              color: snail.crystalReadyToHarvest ? mc : undefined,
            }}>
            <Gem className="h-4 w-4" />
            {snail.crystalReadyToHarvest ? `+${snail.gemsPerHarvest}` : "Harvest"}
          </motion.button>
          <button onClick={() => setShowSellConfirm(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/20 bg-amber-500/8 px-3 py-2.5 text-sm font-medium text-amber-400/70 hover:bg-amber-500/15 hover:text-amber-400 transition-colors">
            <TrendingUp className="h-4 w-4" /> Sell
          </button>
        </div>

        <p className="mt-2 text-center text-xs text-muted-foreground/50">
          Instant sell: <span className="text-amber-400/60">{snail.sellValue} gems</span>
        </p>
      </motion.div>

      <AnimatePresence>
        {showSellConfirm && <SellConfirm snail={snail} onConfirm={handleSell} onCancel={() => setShowSellConfirm(false)} />}
      </AnimatePresence>
    </>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function GardenPage() {
  const { data: snails, isLoading } = useGetSnails();
  const { data: summary } = useGetPlayerSummary();
  const { data: playerRaw } = useGetPlayer();
  const player = playerRaw as typeof playerRaw & { foodSupplies?: number; mistSupplies?: number };
  const foodSupplies = player?.foodSupplies ?? 20;
  const mistSupplies = player?.mistSupplies ?? 20;
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedSnail = snails?.find(s => s.id === selectedId) ?? snails?.[0] ?? null;

  useEffect(() => {
    if (snails?.length && !selectedId) setSelectedId(snails[0].id);
  }, [snails?.length]);

  function handleSold() {
    const remaining = snails?.filter(s => s.id !== selectedId);
    setSelectedId(remaining?.[0]?.id ?? null);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-5">
      {summary && (
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: "Snails", value: summary.totalSnails },
            { label: "Avg Happy", value: `${summary.avgHappiness}%` },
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

      {isLoading
        ? <div className="h-[340px] rounded-2xl border border-white/5 bg-card animate-pulse" />
        : <Terrarium snails={(snails ?? []) as Snail[]} selectedId={selectedId} onSelect={setSelectedId} />}

      {(snails?.length ?? 0) > 1 && (
        <div className="flex gap-2 flex-wrap">
          {snails?.map(s => {
            const rc = RARITY_COLORS[s.rarity] ?? "#9ca3af";
            const hasNeeds = s.hunger < 35 || s.thirst < 35;
            return (
              <button key={s.id} onClick={() => setSelectedId(s.id)}
                className="flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all"
                style={{
                  borderColor: selectedId === s.id ? `${rc}60` : "rgba(255,255,255,0.1)",
                  backgroundColor: selectedId === s.id ? `${rc}15` : "transparent",
                  color: selectedId === s.id ? rc : undefined,
                }}>
                {hasNeeds && <span className="text-amber-400">●</span>}
                {s.name}
              </button>
            );
          })}
        </div>
      )}

      <AnimatePresence mode="wait">
        {selectedSnail && (
          <CarePanel key={selectedSnail.id} snail={selectedSnail as Snail}
            foodSupplies={foodSupplies} mistSupplies={mistSupplies} onSold={handleSold} />
        )}
      </AnimatePresence>
    </div>
  );
}
