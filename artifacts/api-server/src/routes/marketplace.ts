import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getOrCreatePlayer } from "./player";
import {
  ROCK_TYPES, MINERALS, SNAIL_BODY_COLORS, NPC_TRADERS,
  pickWeightedRandom, assignMineralForRock, computeSellValue,
} from "../lib/gameData";
import { enrichSnail } from "./snails";

const router = Router();

interface NpcListing {
  id: string;
  snailId: null;
  snailName: string;
  rockType: string;
  rarity: string;
  shellColor: string;
  bodyColor: string;
  crystalMineralType: string;
  crystalMineralColor: string;
  mineralRarity: string;
  mineralGemsMultiplier: number;
  askingPrice: number;
  sellerId: number;
  sellerName: string;
  isPlayerListing: false;
  listedAt: string;
}

// Seeded pseudo-random (deterministic per day so listings feel consistent for the session)
function seededRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function generateNpcListings(count = 8): NpcListing[] {
  const today = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const rand = seededRand(today * 31337);

  const adjectives = ["Mossy", "Rocky", "Pebbly", "Stony", "Craggy", "Dusty", "Flinty", "Sparkly", "Cloudy", "Muddy"];
  const nouns = ["Boulder", "Cobble", "Chip", "Cairn", "Slate", "Agate", "Pebble", "Flint", "Topaz", "Opal"];

  return Array.from({ length: count }, (_, i) => {
    const rockTypes = [...ROCK_TYPES];
    const rockIdx = Math.floor(rand() * rockTypes.length);
    const rock = rockTypes[rockIdx];
    const compatible = rock.compatibleMinerals;
    const mineralName = compatible[Math.floor(rand() * compatible.length)];
    const mineral = MINERALS.find(m => m.name === mineralName) ?? MINERALS[0];
    const bodyColor = SNAIL_BODY_COLORS[Math.floor(rand() * SNAIL_BODY_COLORS.length)];
    const traderIdx = Math.floor(rand() * NPC_TRADERS.length);
    const nameParts = `${adjectives[Math.floor(rand() * adjectives.length)]} ${nouns[Math.floor(rand() * nouns.length)]}`;
    const baseValue = computeSellValue(rock.rarity, mineral.rarity);
    // NPC asks 20–60% above sell value
    const markup = 1.2 + rand() * 0.4;
    const askingPrice = Math.round(baseValue * markup);

    // Listed at a random time in the last 48h
    const hoursAgo = rand() * 48;
    const listedAt = new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();

    return {
      id: `npc-${today}-${i}`,
      snailId: null,
      snailName: nameParts,
      rockType: rock.name,
      rarity: rock.rarity,
      shellColor: rock.shellColor,
      bodyColor,
      crystalMineralType: mineral.name,
      crystalMineralColor: mineral.color,
      mineralRarity: mineral.rarity,
      mineralGemsMultiplier: mineral.gemsMultiplier,
      askingPrice,
      sellerId: 100 + traderIdx,
      sellerName: NPC_TRADERS[traderIdx],
      isPlayerListing: false as const,
      listedAt,
    };
  });
}

router.get("/marketplace", async (req, res) => {
  // Player's listed snails
  const playerSnails = await db.select().from(snailsTable)
    .where(and(eq(snailsTable.playerId, 1), eq(snailsTable.isListed, true)));

  const playerListings = playerSnails.map(snail => {
    const enriched = enrichSnail(snail);
    return {
      id: `player-${snail.id}`,
      snailId: snail.id,
      snailName: snail.name,
      rockType: snail.rockType,
      rarity: snail.rarity,
      shellColor: snail.shellColor,
      bodyColor: snail.bodyColor,
      crystalMineralType: snail.crystalMineralType,
      crystalMineralColor: enriched.crystalMineralColor,
      mineralRarity: enriched.mineralRarity,
      mineralGemsMultiplier: enriched.mineralGemsMultiplier,
      askingPrice: snail.listingPrice ?? enriched.sellValue,
      sellerId: 1,
      sellerName: "You",
      isPlayerListing: true,
      listedAt: snail.createdAt.toISOString(),
    };
  });

  const npcListings = generateNpcListings(8);

  return res.json([...playerListings, ...npcListings]);
});

// POST /marketplace/:id/trade — swap one of your snails for an NPC listing
router.post("/marketplace/:id/trade", async (req, res) => {
  const listingId = req.params.id;
  const { snailId } = req.body ?? {};
  if (!snailId || typeof snailId !== "number") {
    return res.status(400).json({ error: "snailId is required" });
  }

  if (!listingId.startsWith("npc-")) {
    return res.status(400).json({ error: "Can only trade for NPC listings" });
  }

  const npcListings = generateNpcListings(8);
  const listing = npcListings.find(l => l.id === listingId);
  if (!listing) return res.status(404).json({ error: "Listing not found or has expired" });

  const [yourSnail] = await db.select().from(snailsTable).where(eq(snailsTable.id, snailId));
  if (!yourSnail || yourSnail.playerId !== 1) {
    return res.status(404).json({ error: "Your snail not found" });
  }
  if (yourSnail.isListed) {
    return res.status(400).json({ error: "Delist your snail from the marketplace before trading it" });
  }

  const yourMineral = MINERALS.find(m => m.name === yourSnail.crystalMineralType) ?? MINERALS[0];
  const yourValue = computeSellValue(yourSnail.rarity, yourMineral.rarity);
  const theirValue = listing.askingPrice;
  const gemDiff = theirValue - yourValue; // positive = you pay more

  const player = await getOrCreatePlayer();
  if (gemDiff > 0 && player.gems < gemDiff) {
    return res.status(400).json({ error: `Not enough gems for value difference. Need ${gemDiff}, have ${player.gems}` });
  }

  // Remove your snail, create their snail, adjust gems
  await db.delete(snailsTable).where(eq(snailsTable.id, snailId));

  const theirMineral = MINERALS.find(m => m.name === listing.crystalMineralType) ?? MINERALS[0];
  const [newSnail] = await db.insert(snailsTable).values({
    playerId: 1,
    name: listing.snailName,
    rockType: listing.rockType,
    rarity: listing.rarity,
    shellColor: listing.shellColor,
    bodyColor: listing.bodyColor,
    crystalMineralType: theirMineral.name,
    crystalMineralColor: theirMineral.color,
    happiness: 75,
    hunger: 70,
    thirst: 70,
    energy: 85,
    calcium: 65,
    crystalCount: 0,
    isAsleep: false,
    isListed: false,
  }).returning();

  const newGems = player.gems - gemDiff; // subtracts if positive, adds if negative
  await db.update(playersTable).set({ gems: newGems }).where(eq(playersTable.id, 1));

  return res.json({ snail: enrichSnail(newSnail), gemDiff, newPlayerGems: newGems });
});

router.post("/marketplace/:id/buy", async (req, res) => {
  const listingId = req.params.id;
  const player = await getOrCreatePlayer();

  // Player listing (delist from self — weird but handle gracefully, disallow)
  if (listingId.startsWith("player-")) {
    const snailId = parseInt(listingId.replace("player-", ""), 10);
    const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, snailId));
    if (!snail) return res.status(404).json({ error: "Listing not found" });
    if (!snail.isListed) return res.status(400).json({ error: "Snail is no longer listed" });
    return res.status(400).json({ error: "You cannot buy your own listing — delist it instead" });
  }

  // NPC listing — parse deterministic data to find what snail to create
  if (!listingId.startsWith("npc-")) {
    return res.status(404).json({ error: "Listing not found" });
  }

  const npcListings = generateNpcListings(8);
  const listing = npcListings.find(l => l.id === listingId);
  if (!listing) return res.status(404).json({ error: "Listing not found or has expired" });

  if (player.gems < listing.askingPrice) {
    return res.status(400).json({ error: `Not enough gems. You need ${listing.askingPrice}, have ${player.gems}` });
  }

  // Create the snail in the player's collection
  const mineral = MINERALS.find(m => m.name === listing.crystalMineralType) ?? MINERALS[0];
  const [newSnail] = await db.insert(snailsTable).values({
    playerId: 1,
    name: listing.snailName,
    rockType: listing.rockType,
    rarity: listing.rarity,
    shellColor: listing.shellColor,
    bodyColor: listing.bodyColor,
    crystalMineralType: mineral.name,
    crystalMineralColor: mineral.color,
    happiness: 75,
    hunger: 70,
    thirst: 70,
    energy: 85,
    calcium: 65,
    crystalCount: 0,
    isAsleep: false,
    isListed: false,
  }).returning();

  const newGems = player.gems - listing.askingPrice;
  await db.update(playersTable).set({ gems: newGems }).where(eq(playersTable.id, 1));

  return res.json({ snail: enrichSnail(newSnail), gemsPaid: listing.askingPrice, newPlayerGems: newGems });
});

export default router;
