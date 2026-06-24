import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { getOrCreatePlayer } from "./player";
import {
  decayNeeds, computeHappiness, computeCrystals, computeGemsPerHarvest,
  computeSellValue, MINERALS, FOODS,
} from "../lib/gameData";

const router = Router();

export function enrichSnail(snail: typeof snailsTable.$inferSelect) {
  const { hunger, thirst, energy } = decayNeeds(snail);
  const calcium = snail.calcium;
  const happiness = computeHappiness(hunger, thirst, energy, calcium);
  const mineral = MINERALS.find(m => m.name === snail.crystalMineralType) ?? MINERALS[0];
  const { crystalCount, crystalProgress, crystalReadyToHarvest } = computeCrystals(happiness, snail.createdAt, snail.lastHarvestedAt, mineral.growthRate);
  const gemsPerHarvest = crystalReadyToHarvest ? computeGemsPerHarvest(crystalCount, mineral, happiness) : 0;
  const sellValue = computeSellValue(snail.rarity, mineral.rarity);

  return {
    id: snail.id,
    name: snail.name,
    rockType: snail.rockType,
    rarity: snail.rarity,
    shellColor: snail.shellColor,
    bodyColor: snail.bodyColor,
    crystalMineralType: snail.crystalMineralType,
    crystalMineralColor: mineral.color,
    mineralRarity: mineral.rarity,
    mineralGemsMultiplier: mineral.gemsMultiplier,
    happiness,
    hunger: Math.round(hunger * 10) / 10,
    thirst: Math.round(thirst * 10) / 10,
    energy: Math.round(energy * 10) / 10,
    calcium: Math.round(calcium * 10) / 10,
    crystalCount,
    crystalProgress,
    crystalReadyToHarvest,
    gemsPerHarvest,
    sellValue,
    isAsleep: snail.isAsleep,
    isListed: snail.isListed,
    listingPrice: snail.listingPrice ?? null,
    lastFedAt: snail.lastFedAt?.toISOString() ?? null,
    lastMistedAt: snail.lastMistedAt?.toISOString() ?? null,
    lastInteractedAt: snail.lastInteractedAt?.toISOString() ?? null,
    breedCooldownUntil: snail.breedCooldownUntil?.toISOString() ?? null,
    parentAId: snail.parentAId ?? null,
    parentBId: snail.parentBId ?? null,
    createdAt: snail.createdAt.toISOString(),
  };
}

// GET /snails — only return non-listed snails (garden view)
router.get("/snails", async (req, res) => {
  const snails = await db.select().from(snailsTable)
    .where(and(eq(snailsTable.playerId, 1), eq(snailsTable.isListed, false)));
  return res.json(snails.map(enrichSnail));
});

router.get("/snails/:id", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  return res.json(enrichSnail(snail));
});

router.patch("/snails/:id/name", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const { name } = req.body ?? {};
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ error: "Name is required" });
  }
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  const [updated] = await db.update(snailsTable).set({ name: name.trim().slice(0, 32) }).where(eq(snailsTable.id, id)).returning();
  return res.json(enrichSnail(updated));
});

router.post("/snails/:id/feed", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const { foodId } = req.body ?? {};
  const food = FOODS.find(f => f.id === foodId);
  if (!food) return res.status(400).json({ error: "Food not found" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  const player = await getOrCreatePlayer();
  if (player.foodSupplies <= 0) return res.status(400).json({ error: "Out of food! Buy more supplies." });
  const { hunger } = decayNeeds(snail);
  if (hunger > 85) return res.status(400).json({ error: "Snail is not hungry yet" });
  const newHunger = Math.min(100, hunger + food.hungerRestore);
  const newCalcium = Math.min(100, snail.calcium + food.calciumBonus);
  await db.update(playersTable).set({ foodSupplies: player.foodSupplies - 1 }).where(eq(playersTable.id, 1));
  const [updated] = await db.update(snailsTable)
    .set({ hunger: newHunger, calcium: newCalcium, lastFedAt: new Date() })
    .where(eq(snailsTable.id, id)).returning();
  return res.json(enrichSnail(updated));
});

router.post("/snails/:id/mist", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  const player = await getOrCreatePlayer();
  if (player.mistSupplies <= 0) return res.status(400).json({ error: "Out of mist! Buy more supplies." });
  await db.update(playersTable).set({ mistSupplies: player.mistSupplies - 1 }).where(eq(playersTable.id, 1));
  const [updated] = await db.update(snailsTable)
    .set({ thirst: 100, lastMistedAt: new Date() })
    .where(eq(snailsTable.id, id)).returning();
  return res.json(enrichSnail(updated));
});

router.post("/snails/:id/interact", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  const { energy } = decayNeeds(snail);
  if (energy < 10) return res.status(400).json({ error: "Snail is too tired to interact with right now" });
  if (snail.isAsleep) return res.status(400).json({ error: "Snail is asleep — let it rest" });
  const [updated] = await db.update(snailsTable)
    .set({ energy: Math.max(0, energy - 10), lastInteractedAt: new Date() })
    .where(eq(snailsTable.id, id)).returning();
  return res.json(enrichSnail(updated));
});

router.post("/snails/:id/harvest", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  const { hunger, thirst, energy } = decayNeeds(snail);
  const happiness = computeHappiness(hunger, thirst, energy, snail.calcium);
  const mineral = MINERALS.find(m => m.name === snail.crystalMineralType) ?? MINERALS[0];
  const { crystalCount, crystalReadyToHarvest } = computeCrystals(happiness, snail.createdAt, snail.lastHarvestedAt, mineral.growthRate);
  if (!crystalReadyToHarvest) {
    return res.status(400).json({ error: "No crystals ready to harvest yet — keep your snail happy!" });
  }
  const gemsEarned = computeGemsPerHarvest(crystalCount, mineral, happiness);
  const player = await getOrCreatePlayer();
  const newGems = player.gems + gemsEarned;
  await db.update(playersTable).set({ gems: newGems, totalHarvested: player.totalHarvested + gemsEarned }).where(eq(playersTable.id, 1));
  const [updated] = await db.update(snailsTable).set({ lastHarvestedAt: new Date() }).where(eq(snailsTable.id, id)).returning();
  return res.json({ gemsEarned, crystalsHarvested: crystalCount, snail: enrichSnail(updated), newPlayerGems: newGems });
});

// POST /snails/:id/sell — instant sell
router.post("/snails/:id/sell", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  if (snail.isListed) return res.status(400).json({ error: "Delist the snail from the marketplace before selling" });
  const mineral = MINERALS.find(m => m.name === snail.crystalMineralType) ?? MINERALS[0];
  const gemsEarned = computeSellValue(snail.rarity, mineral.rarity);
  const player = await getOrCreatePlayer();
  const newGems = player.gems + gemsEarned;
  await db.update(playersTable).set({ gems: newGems }).where(eq(playersTable.id, 1));
  await db.delete(snailsTable).where(eq(snailsTable.id, id));
  return res.json({ gemsEarned, newPlayerGems: newGems });
});

// POST /snails/:id/list — list on marketplace
router.post("/snails/:id/list", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const { askingPrice } = req.body ?? {};
  if (!askingPrice || typeof askingPrice !== "number" || askingPrice < 1) {
    return res.status(400).json({ error: "askingPrice must be a positive integer" });
  }
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  if (snail.isListed) return res.status(400).json({ error: "Already listed" });
  const [updated] = await db.update(snailsTable)
    .set({ isListed: true, listingPrice: Math.round(askingPrice) })
    .where(eq(snailsTable.id, id)).returning();
  return res.json(enrichSnail(updated));
});

// POST /snails/:id/delist — remove from marketplace
router.post("/snails/:id/delist", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });
  const [updated] = await db.update(snailsTable)
    .set({ isListed: false, listingPrice: null })
    .where(eq(snailsTable.id, id)).returning();
  return res.json(enrichSnail(updated));
});

export default router;
