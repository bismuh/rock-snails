import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { decayNeeds, computeHappiness, computeCrystals, MINERALS } from "../lib/gameData";

const router = Router();

export async function getOrCreatePlayer() {
  const [existing] = await db.select().from(playersTable).where(eq(playersTable.id, 1));
  if (existing) return existing;
  const [created] = await db.insert(playersTable).values({ gems: 500, totalHarvested: 0, foodSupplies: 20, mistSupplies: 20 }).returning();
  return created;
}

router.get("/player", async (req, res) => {
  const player = await getOrCreatePlayer();
  const snails = await db.select().from(snailsTable).where(eq(snailsTable.playerId, 1));
  res.json({
    id: player.id,
    gems: player.gems,
    totalSnails: snails.length,
    totalHarvested: player.totalHarvested,
    foodSupplies: player.foodSupplies,
    mistSupplies: player.mistSupplies,
    createdAt: player.createdAt.toISOString(),
  });
});

// Bundle prices: food 5→15 gems, 10→25 gems | mist 5→10 gems, 10→18 gems
const SUPPLY_BUNDLES: Record<string, Record<number, number>> = {
  food: { 5: 15, 10: 25 },
  mist: { 5: 10, 10: 18 },
};

router.post("/player/buy-supplies", async (req, res) => {
  const { type, amount } = req.body ?? {};
  if (type !== "food" && type !== "mist") return res.status(400).json({ error: "type must be 'food' or 'mist'" });
  const validAmounts = [5, 10];
  if (!validAmounts.includes(amount)) return res.status(400).json({ error: "amount must be 5 or 10" });
  const cost = SUPPLY_BUNDLES[type][amount];
  const player = await getOrCreatePlayer();
  if (player.gems < cost) return res.status(400).json({ error: `Not enough gems. Need ${cost}, have ${player.gems}.` });
  const newGems = player.gems - cost;
  const update = type === "food"
    ? { gems: newGems, foodSupplies: player.foodSupplies + amount }
    : { gems: newGems, mistSupplies: player.mistSupplies + amount };
  await db.update(playersTable).set(update).where(eq(playersTable.id, 1));
  const updated = await getOrCreatePlayer();
  return res.json({
    gems: updated.gems,
    foodSupplies: updated.foodSupplies,
    mistSupplies: updated.mistSupplies,
  });
});

router.get("/player/summary", async (req, res) => {
  const player = await getOrCreatePlayer();
  const snails = await db.select().from(snailsTable).where(eq(snailsTable.playerId, 1));

  if (snails.length === 0) {
    return res.json({
      gems: player.gems,
      foodSupplies: player.foodSupplies,
      mistSupplies: player.mistSupplies,
      totalSnails: 0,
      avgHappiness: 0,
      crystalsReady: 0,
      happiestSnailName: null,
      totalCrystalsGrown: 0,
    });
  }

  let totalHappiness = 0;
  let crystalsReady = 0;
  let maxHappiness = -1;
  let happiestName: string | null = null;
  let totalCrystals = 0;

  for (const snail of snails) {
    const { hunger, thirst, energy } = decayNeeds(snail);
    const happiness = computeHappiness(hunger, thirst, energy, snail.calcium);
    totalHappiness += happiness;
    if (happiness > maxHappiness) {
      maxHappiness = happiness;
      happiestName = snail.name;
    }
    const mineral = MINERALS.find(m => m.name === snail.crystalMineralType) ?? MINERALS[0];
    const { crystalCount, crystalReadyToHarvest } = computeCrystals(happiness, snail.createdAt, snail.lastHarvestedAt, mineral.growthRate);
    totalCrystals += crystalCount;
    if (crystalReadyToHarvest) crystalsReady++;
  }

  return res.json({
    gems: player.gems,
    foodSupplies: player.foodSupplies,
    mistSupplies: player.mistSupplies,
    totalSnails: snails.length,
    avgHappiness: Math.round((totalHappiness / snails.length) * 10) / 10,
    crystalsReady,
    happiestSnailName: happiestName,
    totalCrystalsGrown: totalCrystals,
  });
});

export { router as default };
