import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreatePlayer } from "./player";
import {
  decayNeeds, computeHappiness, computeCrystals, computeGemsPerHarvest,
  MINERALS, FOODS,
} from "../lib/gameData";

const router = Router();

function enrichSnail(snail: typeof snailsTable.$inferSelect) {
  const { hunger, thirst, energy } = decayNeeds(snail);
  const calcium = snail.calcium;
  const happiness = computeHappiness(hunger, thirst, energy, calcium);
  const { crystalCount, crystalReadyToHarvest } = computeCrystals(happiness, snail.createdAt, snail.lastFedAt);
  const mineral = MINERALS.find(m => m.name === snail.crystalMineralType) ?? MINERALS[0];
  const gemsPerHarvest = crystalReadyToHarvest ? computeGemsPerHarvest(crystalCount, mineral, happiness) : 0;

  return {
    id: snail.id,
    name: snail.name,
    rockType: snail.rockType,
    rarity: snail.rarity,
    shellColor: snail.shellColor,
    bodyColor: snail.bodyColor,
    crystalMineralType: snail.crystalMineralType,
    crystalMineralColor: mineral.color,
    happiness,
    hunger: Math.round(hunger * 10) / 10,
    thirst: Math.round(thirst * 10) / 10,
    energy: Math.round(energy * 10) / 10,
    calcium: Math.round(calcium * 10) / 10,
    crystalCount,
    crystalReadyToHarvest,
    gemsPerHarvest,
    isAsleep: snail.isAsleep,
    lastFedAt: snail.lastFedAt?.toISOString() ?? null,
    lastMistedAt: snail.lastMistedAt?.toISOString() ?? null,
    lastInteractedAt: snail.lastInteractedAt?.toISOString() ?? null,
    breedCooldownUntil: snail.breedCooldownUntil?.toISOString() ?? null,
    parentAId: snail.parentAId ?? null,
    parentBId: snail.parentBId ?? null,
    createdAt: snail.createdAt.toISOString(),
  };
}

router.get("/snails", async (req, res) => {
  const snails = await db.select().from(snailsTable).where(eq(snailsTable.playerId, 1));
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

  const { hunger } = decayNeeds(snail);
  if (hunger > 85) return res.status(400).json({ error: "Snail is not hungry yet" });

  const newHunger = Math.min(100, hunger + food.hungerRestore);
  const newCalcium = Math.min(100, snail.calcium + food.calciumBonus);
  const [updated] = await db.update(snailsTable)
    .set({ hunger: newHunger, calcium: newCalcium, lastFedAt: new Date() })
    .where(eq(snailsTable.id, id))
    .returning();
  return res.json(enrichSnail(updated));
});

router.post("/snails/:id/mist", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });

  const [updated] = await db.update(snailsTable)
    .set({ thirst: 100, lastMistedAt: new Date() })
    .where(eq(snailsTable.id, id))
    .returning();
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

  const newEnergy = Math.max(0, energy - 10);
  const [updated] = await db.update(snailsTable)
    .set({ energy: newEnergy, lastInteractedAt: new Date() })
    .where(eq(snailsTable.id, id))
    .returning();
  return res.json(enrichSnail(updated));
});

router.post("/snails/:id/harvest", async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const [snail] = await db.select().from(snailsTable).where(eq(snailsTable.id, id));
  if (!snail) return res.status(404).json({ error: "Snail not found" });

  const { hunger, thirst, energy } = decayNeeds(snail);
  const happiness = computeHappiness(hunger, thirst, energy, snail.calcium);
  const { crystalCount, crystalReadyToHarvest } = computeCrystals(happiness, snail.createdAt, snail.lastFedAt);

  if (!crystalReadyToHarvest) {
    return res.status(400).json({ error: "No crystals ready to harvest yet — keep your snail happy!" });
  }

  const mineral = MINERALS.find(m => m.name === snail.crystalMineralType) ?? MINERALS[0];
  const gemsEarned = computeGemsPerHarvest(crystalCount, mineral, happiness);

  const player = await getOrCreatePlayer();
  const newGems = player.gems + gemsEarned;

  await db.update(playersTable).set({ gems: newGems, totalHarvested: player.totalHarvested + gemsEarned }).where(eq(playersTable.id, 1));
  const [updated] = await db.update(snailsTable)
    .set({ lastFedAt: new Date() })
    .where(eq(snailsTable.id, id))
    .returning();

  return res.json({
    gemsEarned,
    crystalsHarvested: crystalCount,
    snail: enrichSnail(updated),
    newPlayerGems: newGems,
  });
});

export { enrichSnail };
export default router;
