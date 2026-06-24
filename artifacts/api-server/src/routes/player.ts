import { Router, type Request, type Response } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { decayNeeds, computeHappiness, computeCrystals, MINERALS, FOODS } from "../lib/gameData";

const router = Router();

const PLAYER_COOKIE = "rsg_pid";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000;

export const DEFAULT_FOOD_INVENTORY: Record<string, number> = Object.fromEntries(
  FOODS.map(f => [f.name, 3]),
);

export function getFoodInventory(player: { foodInventory: Record<string, number> | null | undefined }): Record<string, number> {
  if (player.foodInventory && Object.keys(player.foodInventory).length > 0) {
    return player.foodInventory;
  }
  return { ...DEFAULT_FOOD_INVENTORY };
}

export async function getOrCreatePlayerByCookie(req: Request, res: Response) {
  let playerKey = req.cookies?.[PLAYER_COOKIE] as string | undefined;

  if (!playerKey) {
    playerKey = crypto.randomUUID();
    res.cookie(PLAYER_COOKIE, playerKey, {
      maxAge: COOKIE_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
    });
  }

  const [existing] = await db.select().from(playersTable)
    .where(eq(playersTable.playerKey, playerKey));
  if (existing) return existing;

  const [created] = await db.insert(playersTable).values({
    playerKey,
    gems: 500,
    totalHarvested: 0,
    foodInventory: { ...DEFAULT_FOOD_INVENTORY },
    mistSupplies: 20,
  }).returning();
  return created;
}

router.get("/player", async (req, res) => {
  const player = await getOrCreatePlayerByCookie(req, res);
  const snails = await db.select().from(snailsTable).where(eq(snailsTable.playerId, player.id));
  res.json({
    id: player.id,
    gems: player.gems,
    totalSnails: snails.length,
    totalHarvested: player.totalHarvested,
    foodInventory: getFoodInventory(player),
    mistSupplies: player.mistSupplies,
    createdAt: player.createdAt.toISOString(),
  });
});

const SUPPLY_BUNDLES: Record<string, Record<number, number>> = {
  mist: { 5: 10, 10: 18 },
};

router.post("/player/buy-supplies", async (req, res) => {
  const { type, amount } = req.body ?? {};
  if (type !== "mist") return res.status(400).json({ error: "type must be 'mist'" });
  const validAmounts = [5, 10];
  if (!validAmounts.includes(amount)) return res.status(400).json({ error: "amount must be 5 or 10" });
  const cost = SUPPLY_BUNDLES[type][amount];
  const player = await getOrCreatePlayerByCookie(req, res);
  if (player.gems < cost) return res.status(400).json({ error: `Not enough gems. Need ${cost}, have ${player.gems}.` });
  const newGems = player.gems - cost;
  await db.update(playersTable).set({ gems: newGems, mistSupplies: player.mistSupplies + amount }).where(eq(playersTable.id, player.id));
  const [updated] = await db.select().from(playersTable).where(eq(playersTable.id, player.id));
  return res.json({
    gems: updated.gems,
    foodInventory: getFoodInventory(updated),
    mistSupplies: updated.mistSupplies,
  });
});

// Buy 3 of a specific food type for 6 gems
router.post("/player/buy-food", async (req, res) => {
  const { foodName } = req.body ?? {};
  const food = FOODS.find(f => f.name === foodName);
  if (!food) return res.status(400).json({ error: "Unknown food" });
  const COST = 6;
  const QTY = 3;
  const player = await getOrCreatePlayerByCookie(req, res);
  if (player.gems < COST) return res.status(400).json({ error: `Not enough gems. Need ${COST}, have ${player.gems}.` });
  const inv = getFoodInventory(player);
  inv[food.name] = (inv[food.name] ?? 0) + QTY;
  await db.update(playersTable).set({ gems: player.gems - COST, foodInventory: inv }).where(eq(playersTable.id, player.id));
  const [updated] = await db.select().from(playersTable).where(eq(playersTable.id, player.id));
  return res.json({
    gems: updated.gems,
    foodInventory: getFoodInventory(updated),
    mistSupplies: updated.mistSupplies,
  });
});

router.get("/player/summary", async (req, res) => {
  const player = await getOrCreatePlayerByCookie(req, res);
  const snails = await db.select().from(snailsTable).where(eq(snailsTable.playerId, player.id));

  if (snails.length === 0) {
    return res.json({
      gems: player.gems,
      foodInventory: getFoodInventory(player),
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
    foodInventory: getFoodInventory(player),
    mistSupplies: player.mistSupplies,
    totalSnails: snails.length,
    avgHappiness: Math.round((totalHappiness / snails.length) * 10) / 10,
    crystalsReady,
    happiestSnailName: happiestName,
    totalCrystalsGrown: totalCrystals,
  });
});

export { router as default };
