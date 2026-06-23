import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq, avg, count } from "drizzle-orm";
import { decayNeeds, computeHappiness, computeCrystals, MINERALS } from "../lib/gameData";

const router = Router();

async function getOrCreatePlayer() {
  const [existing] = await db.select().from(playersTable).where(eq(playersTable.id, 1));
  if (existing) return existing;
  const [created] = await db.insert(playersTable).values({ gems: 500, totalHarvested: 0 }).returning();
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
    createdAt: player.createdAt.toISOString(),
  });
});

router.get("/player/summary", async (req, res) => {
  const player = await getOrCreatePlayer();
  const snails = await db.select().from(snailsTable).where(eq(snailsTable.playerId, 1));

  if (snails.length === 0) {
    return res.json({
      gems: player.gems,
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
    const { crystalCount, crystalReadyToHarvest } = computeCrystals(happiness, snail.createdAt, snail.lastFedAt);
    totalCrystals += crystalCount;
    if (crystalReadyToHarvest) crystalsReady++;
  }

  return res.json({
    gems: player.gems,
    totalSnails: snails.length,
    avgHappiness: Math.round((totalHappiness / snails.length) * 10) / 10,
    crystalsReady,
    happiestSnailName: happiestName,
    totalCrystalsGrown: totalCrystals,
  });
});

export { getOrCreatePlayer };
export default router;
