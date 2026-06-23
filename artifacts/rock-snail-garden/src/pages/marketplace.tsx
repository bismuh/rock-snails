import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetMarketplace, useGetSnails, useBuyMarketplaceListing,
  useListSnailOnMarket, useDelistSnailFromMarket,
  getGetMarketplaceQueryKey, getGetSnailsQueryKey, getGetPlayerQueryKey,
} from "@workspace/api-client-react";
import { Gem, Star, Sparkles, ShoppingBag, Tag, X, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const RARITY_COLORS: Record<string, string> = {
  common: "#9ca3af",
  uncommon: "#34d399",
  rare: "#60a5fa",
  legendary: "#f59e0b",
};

function SnailMini({ shellColor, bodyColor, crystalColor, rarity }: {
  shellColor: string; bodyColor: string; crystalColor: string; rarity: string;
}) {
  return (
    <svg width="56" height="56" viewBox="0 0 80 80" fill="none">
      <ellipse cx="38" cy="58" rx="22" ry="10" fill={bodyColor} opacity="0.9" />
      <ellipse cx="58" cy="55" rx="9" ry="7" fill={bodyColor} />
      <line x1="60" y1="50" x2="63" y2="44" stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="56" y1="49" x2="58" y2="43" stroke={bodyColor} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="63" cy="44" r="1.8" fill={bodyColor} />
      <circle cx="58" cy="43" r="1.8" fill={bodyColor} />
      <circle cx="35" cy="46" r="19" fill={shellColor} opacity="0.97" />
      <path d="M35 46 Q43 37 43 46 Q43 55 35 55 Q27 55 27 46 Q27 37 35 37" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.3" />
      {/* Crystal glints */}
      <polygon points="28,29 30,21 32,29" fill={crystalColor} opacity="0.9" />
      <polygon points="36,26 38,18 40,26" fill={crystalColor} opacity="0.85" />
    </svg>
  );
}

function ListingCard({
  listing,
  onBuy,
  onDelist,
  gems,
}: {
  listing: ReturnType<typeof useGetMarketplace>["data"] extends (infer L)[] | undefined ? L : never;
  onBuy: (id: string) => void;
  onDelist?: (snailId: number) => void;
  gems: number;
}) {
  const rc = RARITY_COLORS[listing.rarity] ?? "#9ca3af";
  const mc = RARITY_COLORS[listing.mineralRarity] ?? "#9ca3af";
  const canAfford = gems >= listing.askingPrice;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="relative flex flex-col gap-3 rounded-2xl border border-white/8 bg-card p-4 transition-colors hover:border-white/14"
    >
      {/* Player listing badge */}
      {listing.isPlayerListing && (
        <div className="absolute right-3 top-3 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
          Your listing
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="shrink-0">
          <SnailMini
            shellColor={listing.shellColor}
            bodyColor={listing.bodyColor}
            crystalColor={listing.crystalMineralColor}
            rarity={listing.rarity}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-serif font-bold text-foreground truncate">{listing.snailName}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span style={{ color: rc }} className="font-semibold">{listing.rarity}</span>
            <span className="text-muted-foreground">· {listing.rockType}</span>
          </div>
          {/* Mineral rarity — the key differentiator */}
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
              style={{ backgroundColor: `${mc}20`, color: mc, border: `1px solid ${mc}40` }}
            >
              <Sparkles className="h-3 w-3" />
              {listing.crystalMineralType}
              <span className="opacity-70">({listing.mineralRarity})</span>
            </span>
            <span className="text-xs text-muted-foreground">×{listing.mineralGemsMultiplier.toFixed(1)} gems</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            by {listing.sellerName}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Gem className="h-4 w-4 text-primary" />
          <span className="text-lg font-bold font-mono text-primary">{listing.askingPrice}</span>
          <span className="text-xs text-muted-foreground">gems</span>
        </div>

        {listing.isPlayerListing && onDelist && listing.snailId != null ? (
          <button
            onClick={() => onDelist(listing.snailId!)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
          >
            <X className="h-4 w-4" /> Delist
          </button>
        ) : (
          <button
            onClick={() => onBuy(listing.id)}
            disabled={!canAfford}
            className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold transition-all disabled:opacity-35"
            style={{
              backgroundColor: canAfford ? `${rc}20` : undefined,
              color: canAfford ? rc : undefined,
              border: `1px solid ${canAfford ? rc + "50" : "rgba(255,255,255,0.1)"}`,
            }}
          >
            <ShoppingBag className="h-4 w-4" /> Buy
          </button>
        )}
      </div>
    </motion.div>
  );
}

function ListModal({ onClose }: { onClose: () => void }) {
  const { data: snails } = useGetSnails();
  const listMutation = useListSnailOnMarket();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [price, setPrice] = useState("");

  const selectedSnail = snails?.find(s => s.id === selectedId);
  const suggestedPrice = selectedSnail ? selectedSnail.sellValue + Math.round(selectedSnail.sellValue * 0.3) : 0;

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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-white/10 bg-card p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold font-serif">List a Snail</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
          {snails?.map(s => {
            const rc = RARITY_COLORS[s.rarity] ?? "#9ca3af";
            const mc = RARITY_COLORS[s.mineralRarity] ?? "#9ca3af";
            const isSelected = s.id === selectedId;
            return (
              <button
                key={s.id}
                onClick={() => { setSelectedId(s.id); setPrice(String(s.sellValue + Math.round(s.sellValue * 0.3))); }}
                className="flex items-center gap-2 rounded-xl border p-2 text-left transition-all"
                style={{
                  borderColor: isSelected ? `${rc}60` : "rgba(255,255,255,0.08)",
                  backgroundColor: isSelected ? `${rc}10` : "transparent",
                }}
              >
                <SnailMini shellColor={s.shellColor} bodyColor={s.bodyColor} crystalColor={s.crystalMineralColor} rarity={s.rarity} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground">{s.name}</div>
                  <div className="text-xs" style={{ color: rc }}>{s.rarity}</div>
                  <div className="text-xs" style={{ color: mc }}>
                    <Sparkles className="inline h-2.5 w-2.5 mr-0.5" />{s.mineralRarity}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {selectedSnail && (
          <div className="mb-4 rounded-xl border border-white/8 bg-white/3 p-3 text-sm text-muted-foreground">
            Sell value: <span className="text-foreground font-medium">{selectedSnail.sellValue} gems</span>
            {" · "}
            Suggested asking: <span className="text-primary font-medium">{suggestedPrice} gems</span>
          </div>
        )}

        <div className="mb-4 flex items-center gap-2">
          <Gem className="h-5 w-5 text-primary shrink-0" />
          <input
            type="number"
            value={price}
            onChange={e => setPrice(e.target.value)}
            placeholder="Asking price in gems"
            min={1}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
          />
        </div>

        <button
          onClick={handleList}
          disabled={!selectedId || !price || parseInt(price) < 1 || listMutation.isPending}
          className="w-full rounded-xl bg-primary/20 py-2.5 text-sm font-semibold text-primary transition-all hover:bg-primary/30 disabled:opacity-40"
        >
          {listMutation.isPending ? "Listing…" : "List on Marketplace"}
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function MarketplacePage() {
  const { data: listings, isLoading } = useGetMarketplace();
  const { data: snails } = useGetSnails();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "common" | "uncommon" | "rare" | "legendary">("all");
  const [showListModal, setShowListModal] = useState(false);
  const [flash, setFlash] = useState<{ msg: string; gems: number } | null>(null);

  const buyMutation = useBuyMarketplaceListing();
  const delistMutation = useDelistSnailFromMarket();

  // Guess player gems from first snail or query cache
  const player = queryClient.getQueryData<{ gems: number }>(["getPlayer"]);
  const gems = player?.gems ?? 0;

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetMarketplaceQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetSnailsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey() });
  }

  function handleBuy(listingId: string) {
    const listing = listings?.find(l => l.id === listingId);
    if (!listing) return;
    buyMutation.mutate({ id: listingId }, {
      onSuccess: (data) => {
        setFlash({ msg: `${data.snail.name} joins your garden!`, gems: data.gemsPaid });
        setTimeout(() => setFlash(null), 3000);
        invalidate();
      },
      onError: (err: Error) => {
        setFlash({ msg: err.message, gems: 0 });
        setTimeout(() => setFlash(null), 3000);
      },
    });
  }

  function handleDelist(snailId: number) {
    delistMutation.mutate({ id: snailId }, { onSuccess: invalidate });
  }

  const filtered = filter === "all" ? listings : listings?.filter(l => l.rarity === filter || l.mineralRarity === filter);

  const mineralRarityOrder = { legendary: 0, rare: 1, uncommon: 2, common: 3 };
  const sorted = [...(filtered ?? [])].sort((a, b) =>
    (mineralRarityOrder[a.mineralRarity as keyof typeof mineralRarityOrder] ?? 3) -
    (mineralRarityOrder[b.mineralRarity as keyof typeof mineralRarityOrder] ?? 3)
  );

  const canList = (snails?.length ?? 0) > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-foreground">Marketplace</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Trade snails with collectors. Mineral rarity drives value — rarer minerals yield far more gems.
          </p>
        </div>
        <button
          onClick={() => setShowListModal(true)}
          disabled={!canList}
          className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition-all hover:bg-primary/20 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" /> List Snail
        </button>
      </div>

      {/* Mineral rarity legend */}
      <div className="mb-5 flex flex-wrap gap-2">
        <span className="text-xs text-muted-foreground self-center">Mineral rarity:</span>
        {(["common", "uncommon", "rare", "legendary"] as const).map(r => (
          <span
            key={r}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            style={{ backgroundColor: `${RARITY_COLORS[r]}15`, color: RARITY_COLORS[r], border: `1px solid ${RARITY_COLORS[r]}30` }}
          >
            <Sparkles className="h-3 w-3" />
            {r} · ×{r === "common" ? "0.7–1.2" : r === "uncommon" ? "1.6–2.2" : r === "rare" ? "3.5–4.5" : "12–20"} gems
          </span>
        ))}
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap gap-2">
        {(["all", "uncommon", "rare", "legendary"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="rounded-full border px-3 py-1 text-xs font-medium transition-all capitalize"
            style={{
              borderColor: filter === f ? `${f === "all" ? "#6366f1" : RARITY_COLORS[f]}60` : "rgba(255,255,255,0.1)",
              backgroundColor: filter === f ? `${f === "all" ? "#6366f1" : RARITY_COLORS[f]}15` : "transparent",
              color: filter === f ? (f === "all" ? "#6366f1" : RARITY_COLORS[f]) : undefined,
            }}
          >
            {f === "all" ? "All listings" : `${f} mineral`}
          </button>
        ))}
      </div>

      {/* Flash toast */}
      <AnimatePresence>
        {flash && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-4 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-primary"
          >
            <Gem className="h-4 w-4 shrink-0" />
            {flash.msg}
            {flash.gems > 0 && <span className="ml-auto text-muted-foreground">−{flash.gems} gems</span>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Listings grid */}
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
              <ListingCard
                key={listing.id}
                listing={listing}
                onBuy={handleBuy}
                onDelist={listing.isPlayerListing && listing.snailId != null ? handleDelist : undefined}
                gems={gems}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {sorted?.length === 0 && !isLoading && (
        <div className="py-20 text-center text-muted-foreground">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 opacity-30" />
          <p className="text-sm">No listings match this filter</p>
        </div>
      )}

      <AnimatePresence>{showListModal && <ListModal onClose={() => setShowListModal(false)} />}</AnimatePresence>
    </div>
  );
}
