import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMarketplace, useGetSnails, useGetPlayer,
  useBuyMarketplaceListing, useListSnailOnMarket, useDelistSnailFromMarket,
  getGetMarketplaceQueryKey, getGetSnailsQueryKey, getGetPlayerQueryKey,
} from "@workspace/api-client-react";
import { Gem, Sparkles, ShoppingBag, Tag, X, Plus, ArrowLeftRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const RARITY_COLORS: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

type Listing = NonNullable<ReturnType<typeof useGetMarketplace>["data"]>[number];
type Snail = NonNullable<ReturnType<typeof useGetSnails>["data"]>[number];

function SnailMini({ shellColor, bodyColor, crystalColor, size = 56 }: {
  shellColor: string; bodyColor: string; crystalColor: string; size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <ellipse cx="38" cy="58" rx="22" ry="10" fill={bodyColor} opacity="0.9" />
      <ellipse cx="58" cy="55" rx="9" ry="7" fill={bodyColor} />
      <line x1="60" y1="50" x2="63" y2="44" stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="56" y1="49" x2="58" y2="43" stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="63" cy="44" r="1.8" fill={bodyColor} />
      <circle cx="58" cy="43" r="1.8" fill={bodyColor} />
      <circle cx="35" cy="46" r="19" fill={shellColor} opacity="0.97" />
      <path d="M35 46 Q43 37 43 46 Q43 55 35 55 Q27 55 27 46 Q27 37 35 37" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.3" />
      <polygon points="28,29 30,21 32,29" fill={crystalColor} opacity="0.9" />
      <polygon points="36,26 38,18 40,26" fill={crystalColor} opacity="0.85" />
    </svg>
  );
}

// ── Sell value helpers ─────────────────────────────────────────────────────
function snailSellValue(s: Snail): number { return s.sellValue ?? 0; }

// ── Trade Modal ────────────────────────────────────────────────────────────
function TradeModal({ listing, snails, playerGems, onClose }: {
  listing: Listing; snails: Snail[]; playerGems: number; onClose: () => void;
}) {
  const [selectedSnailId, setSelectedSnailId] = useState<number | null>(null);
  const [trading, setTrading] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  const selected = snails.find(s => s.id === selectedSnailId);
  const listingValue = listing.askingPrice;
  const yourValue = selected ? snailSellValue(selected) : 0;
  const gemDiff = listingValue - yourValue; // positive = you pay extra, negative = you receive

  async function handleTrade() {
    if (!selectedSnailId) return;
    if (gemDiff > 0 && playerGems < gemDiff) {
      setError(`You need ${gemDiff} more gems to cover the value difference.`);
      return;
    }
    setTrading(true);
    try {
      const resp = await fetch(`/api/marketplace/${listing.id}/trade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snailId: selectedSnailId }),
      });
      if (!resp.ok) {
        const j = await resp.json().catch(() => ({}));
        setError(j.error ?? "Trade failed");
        return;
      }
      queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetMarketplaceQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
      onClose();
    } catch {
      setError("Network error — try again");
    } finally {
      setTrading(false);
    }
  }

  const mc = RARITY_COLORS[listing.mineralRarity] ?? "#9ca3af";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
        className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-white/10 bg-card p-6 shadow-2xl mx-0 sm:mx-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold font-serif">Propose a Trade</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>

        {/* What you're getting */}
        <div className="mb-4 rounded-xl border border-white/8 bg-white/3 p-3 flex items-center gap-3">
          <SnailMini shellColor={listing.shellColor} bodyColor={listing.bodyColor} crystalColor={listing.crystalMineralColor} />
          <div className="flex-1 min-w-0">
            <div className="font-serif font-bold text-foreground truncate">{listing.snailName}</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              <span style={{ color: RARITY_COLORS[listing.rarity] }}>{listing.rarity}</span>
              {" · "}{listing.rockType}
            </div>
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold mt-1"
              style={{ backgroundColor: `${mc}20`, color: mc, border: `1px solid ${mc}40` }}>
              <Sparkles className="h-3 w-3" />{listing.crystalMineralType} ({listing.mineralRarity})
            </span>
          </div>
          <div className="text-right shrink-0">
            <div className="text-sm font-mono font-bold text-primary">{listing.askingPrice} <Gem className="inline h-3.5 w-3.5" /></div>
            <div className="text-xs text-muted-foreground">asking</div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mb-4 text-muted-foreground">
          <div className="h-px flex-1 bg-white/8" />
          <ArrowLeftRight className="h-4 w-4 shrink-0" />
          <div className="h-px flex-1 bg-white/8" />
        </div>

        {/* Your snail to offer */}
        <p className="mb-2 text-xs font-medium text-muted-foreground">Choose a snail to offer</p>
        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto mb-4">
          {snails.map(s => {
            const rc = RARITY_COLORS[s.rarity] ?? "#9ca3af";
            const sc = RARITY_COLORS[s.mineralRarity] ?? "#9ca3af";
            const isSelected = s.id === selectedSnailId;
            return (
              <button key={s.id} onClick={() => setSelectedSnailId(s.id)}
                className="flex items-center gap-2 rounded-xl border p-2 text-left transition-all"
                style={{
                  borderColor: isSelected ? `${rc}60` : "rgba(255,255,255,0.08)",
                  backgroundColor: isSelected ? `${rc}12` : "transparent",
                }}>
                <SnailMini shellColor={s.shellColor} bodyColor={s.bodyColor} crystalColor={s.crystalMineralColor} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-foreground">{s.name}</div>
                  <div className="text-xs" style={{ color: rc }}>{s.rarity}</div>
                  <div className="text-xs" style={{ color: sc }}>
                    <Sparkles className="inline h-2.5 w-2.5 mr-0.5" />{s.mineralRarity}
                  </div>
                  <div className="text-xs text-muted-foreground font-mono">{snailSellValue(s)} <Gem className="inline h-2.5 w-2.5" /></div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Value breakdown */}
        {selected && (
          <div className="mb-4 rounded-xl border border-white/6 bg-white/3 p-3 text-sm space-y-1.5">
            <div className="flex justify-between text-muted-foreground">
              <span>Their snail value</span><span className="text-foreground font-mono">{listingValue} gems</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Your snail value</span><span className="text-foreground font-mono">{yourValue} gems</span>
            </div>
            <div className="h-px bg-white/8 my-1" />
            <div className="flex justify-between font-semibold">
              <span>{gemDiff > 0 ? "You pay extra" : gemDiff < 0 ? "You receive back" : "Even trade!"}</span>
              <span style={{ color: gemDiff > 0 ? "#f59e0b" : gemDiff < 0 ? "#34d399" : "#9ca3af" }}
                className="font-mono">
                {gemDiff !== 0 && (gemDiff > 0 ? "−" : "+")}{Math.abs(gemDiff)} gems
              </span>
            </div>
            {gemDiff > 0 && playerGems < gemDiff && (
              <p className="text-xs text-red-400">Not enough gems for the difference ({playerGems} / {gemDiff} needed)</p>
            )}
          </div>
        )}

        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

        <button onClick={handleTrade}
          disabled={!selectedSnailId || trading || (gemDiff > 0 && playerGems < gemDiff)}
          className="w-full rounded-xl bg-primary/20 py-2.5 text-sm font-semibold text-primary transition-all hover:bg-primary/30 disabled:opacity-40">
          {trading ? "Trading…" : selected
            ? `Trade ${selected.name} for ${listing.snailName}${gemDiff > 0 ? ` + ${gemDiff} gems` : gemDiff < 0 ? ` (get ${Math.abs(gemDiff)} gems back)` : ""}`
            : "Select a snail to offer"}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── List Modal ─────────────────────────────────────────────────────────────
function ListModal({ snails, onClose }: { snails: Snail[]; onClose: () => void }) {
  const listMutation = useListSnailOnMarket();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [price, setPrice] = useState("");
  const selected = snails.find(s => s.id === selectedId);

  function handleList() {
    if (!selectedId || !price) return;
    listMutation.mutate({ id: selectedId, data: { askingPrice: parseInt(price) } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMarketplaceQueryKey() });
        onClose();
      },
    });
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-white/10 bg-card p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold font-serif">List a Snail</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto mb-4">
          {snails.map(s => {
            const rc = RARITY_COLORS[s.rarity] ?? "#9ca3af";
            const mc = RARITY_COLORS[s.mineralRarity] ?? "#9ca3af";
            const isSelected = s.id === selectedId;
            return (
              <button key={s.id} onClick={() => { setSelectedId(s.id); setPrice(String(Math.round((s.sellValue ?? 0) * 1.3))); }}
                className="flex items-center gap-2 rounded-xl border p-2 text-left transition-all"
                style={{ borderColor: isSelected ? `${rc}60` : "rgba(255,255,255,0.08)", backgroundColor: isSelected ? `${rc}10` : "transparent" }}>
                <SnailMini shellColor={s.shellColor} bodyColor={s.bodyColor} crystalColor={s.crystalMineralColor} size={40} />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{s.name}</div>
                  <div className="text-xs" style={{ color: rc }}>{s.rarity}</div>
                  <div className="text-xs" style={{ color: mc }}>
                    <Sparkles className="inline h-2.5 w-2.5 mr-0.5" />{s.mineralRarity}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {selected && (
          <div className="mb-3 rounded-xl border border-white/6 bg-white/3 p-3 text-xs text-muted-foreground">
            Sell value: <span className="text-foreground font-medium">{selected.sellValue} gems</span>
            {" · "}Suggested: <span className="text-primary font-medium">{Math.round((selected.sellValue ?? 0) * 1.3)} gems</span>
          </div>
        )}
        <div className="mb-4 flex items-center gap-2">
          <Gem className="h-5 w-5 text-primary shrink-0" />
          <input type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="Asking price in gems" min={1}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50" />
        </div>
        <button onClick={handleList} disabled={!selectedId || !price || parseInt(price) < 1 || listMutation.isPending}
          className="w-full rounded-xl bg-primary/20 py-2.5 text-sm font-semibold text-primary hover:bg-primary/30 disabled:opacity-40 transition-all">
          {listMutation.isPending ? "Listing…" : "List on Marketplace"}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Listing Card ───────────────────────────────────────────────────────────
function ListingCard({ listing, onBuy, onTrade, onDelist, playerGems }: {
  listing: Listing; onBuy: (id: string) => void;
  onTrade: (listing: Listing) => void;
  onDelist?: (snailId: number) => void;
  playerGems: number;
}) {
  const rc = RARITY_COLORS[listing.rarity] ?? "#9ca3af";
  const mc = RARITY_COLORS[listing.mineralRarity] ?? "#9ca3af";
  const canAfford = playerGems >= listing.askingPrice;

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className="relative flex flex-col gap-3 rounded-2xl border border-white/8 bg-card p-4 hover:border-white/14 transition-colors">

      {listing.isPlayerListing && (
        <div className="absolute right-3 top-3 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Your listing</div>
      )}

      <div className="flex items-center gap-3">
        <SnailMini shellColor={listing.shellColor} bodyColor={listing.bodyColor} crystalColor={listing.crystalMineralColor} />
        <div className="flex-1 min-w-0">
          <div className="font-serif font-bold text-foreground truncate">{listing.snailName}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
            <span style={{ color: rc }} className="font-semibold">{listing.rarity}</span>
            <span className="text-muted-foreground">· {listing.rockType}</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold mt-1"
            style={{ backgroundColor: `${mc}18`, color: mc, border: `1px solid ${mc}35` }}>
            <Sparkles className="h-3 w-3" />
            {listing.crystalMineralType} <span className="opacity-60">({listing.mineralRarity})</span>
          </span>
          <div className="mt-0.5 text-xs text-muted-foreground">×{listing.mineralGemsMultiplier.toFixed(1)} gems/crystal · by {listing.sellerName}</div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Gem className="h-4 w-4 text-primary" />
          <span className="text-xl font-bold font-mono text-primary">{listing.askingPrice}</span>
          <span className="text-xs text-muted-foreground">gems</span>
        </div>

        {listing.isPlayerListing && onDelist && listing.snailId != null ? (
          <button onClick={() => onDelist(listing.snailId!)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" /> Delist
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => onTrade(listing)}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors">
              <ArrowLeftRight className="h-4 w-4" /> Trade
            </button>
            <button onClick={() => onBuy(listing.id)} disabled={!canAfford}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold transition-all disabled:opacity-35"
              style={{
                backgroundColor: canAfford ? `${rc}18` : undefined,
                color: canAfford ? rc : undefined,
                border: `1px solid ${canAfford ? rc + "45" : "rgba(255,255,255,0.1)"}`,
              }}>
              <ShoppingBag className="h-4 w-4" /> {canAfford ? "Buy" : `${listing.askingPrice - playerGems} short`}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function MarketplacePage() {
  const { data: listings, isLoading } = useGetMarketplace();
  const { data: snails } = useGetSnails();
  const { data: player } = useGetPlayer();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "common" | "uncommon" | "rare" | "legendary">("all");
  const [showListModal, setShowListModal] = useState(false);
  const [tradeListing, setTradeListing] = useState<Listing | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const buyMutation = useBuyMarketplaceListing();
  const delistMutation = useDelistSnailFromMarket();

  const gems = player?.gems ?? 0;

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetMarketplaceQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  function handleBuy(listingId: string) {
    const listing = listings?.find(l => l.id === listingId);
    buyMutation.mutate({ id: listingId }, {
      onSuccess: (data) => {
        showToast(`${data.snail.name} joins your garden! −${data.gemsPaid} gems`);
        invalidate();
      },
      onError: (err: Error) => showToast(err.message ?? "Could not buy"),
    });
  }

  function handleDelist(snailId: number) {
    delistMutation.mutate({ id: snailId }, { onSuccess: invalidate });
  }

  const mineralRarityOrder: Record<string, number> = { legendary: 0, rare: 1, uncommon: 2, common: 3 };
  const filtered = filter === "all" ? listings : listings?.filter(l => l.mineralRarity === filter || l.rarity === filter);
  const sorted = [...(filtered ?? [])].sort((a, b) =>
    (mineralRarityOrder[a.mineralRarity] ?? 3) - (mineralRarityOrder[b.mineralRarity] ?? 3)
  );

  const gardensSnails = snails ?? [];
  const canList = gardensSnails.length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-foreground">Marketplace</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Buy or trade snails with collectors. Mineral rarity determines gem yield — rarer crystals take longer but pay much more.
          </p>
        </div>
        <button onClick={() => setShowListModal(true)} disabled={!canList}
          className="shrink-0 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/20 disabled:opacity-40 transition-all">
          <Plus className="h-4 w-4" /> List Snail
        </button>
      </div>

      {/* Mineral rarity legend */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Mineral rarity:</span>
        {([["common","0.7–1.2×","~2h"], ["uncommon","1.6–2.2×","~4h"], ["rare","3.5–4.5×","~8h"], ["legendary","12–20×","~25h"]] as const).map(([r, mult, time]) => (
          <span key={r} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: `${RARITY_COLORS[r]}15`, color: RARITY_COLORS[r], border: `1px solid ${RARITY_COLORS[r]}30` }}>
            <Sparkles className="h-3 w-3" />{r} · {mult} · {time}/crystal
          </span>
        ))}
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap gap-2">
        {(["all", "uncommon", "rare", "legendary"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="rounded-full border px-3 py-1 text-xs font-medium transition-all capitalize"
            style={{
              borderColor: filter === f ? `${f === "all" ? "#6366f1" : RARITY_COLORS[f]}55` : "rgba(255,255,255,0.1)",
              backgroundColor: filter === f ? `${f === "all" ? "#6366f1" : RARITY_COLORS[f]}15` : "transparent",
              color: filter === f ? (f === "all" ? "#6366f1" : RARITY_COLORS[f]) : undefined,
            }}>
            {f === "all" ? "All listings" : `${f} mineral`}
          </button>
        ))}
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mb-4 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
            <Gem className="h-4 w-4 shrink-0" /> {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gem balance reminder */}
      <div className="mb-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Gem className="h-3.5 w-3.5 text-primary" />
        <span>Your balance: <span className="text-primary font-mono font-medium">{gems} gems</span></span>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 rounded-2xl border border-white/5 bg-card animate-pulse" />
          ))}
        </div>
      ) : (
        <motion.div layout className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {sorted.map(listing => (
              <ListingCard key={listing.id} listing={listing} onBuy={handleBuy}
                onTrade={setTradeListing}
                onDelist={listing.isPlayerListing && listing.snailId != null ? handleDelist : undefined}
                playerGems={gems} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {sorted.length === 0 && !isLoading && (
        <div className="py-20 text-center text-muted-foreground">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 opacity-30" />
          <p className="text-sm">No listings match this filter</p>
        </div>
      )}

      <AnimatePresence>
        {showListModal && <ListModal snails={gardensSnails} onClose={() => setShowListModal(false)} />}
        {tradeListing && (
          <TradeModal listing={tradeListing} snails={gardensSnails} playerGems={gems}
            onClose={() => setTradeListing(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
