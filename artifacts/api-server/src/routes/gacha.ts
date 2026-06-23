import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreatePlayer } from "./player";
import {
  ROCK_TYPES, MINERALS, SNAIL_BODY_COLORS,
  pickWeightedRandom, assignMineralForRock,
} from "../lib/gameData";
import { enrichSnail } from "./snails";

const router = Router();

const PULL_COSTS: Record<number, number> = { 1: 100, 10: 900 };

function generateSnailName() {
  const adjectives = ["Mossy", "Rocky", "Pebbly", "Stony", "Craggy", "Dusty", "Flinty", "Gravely", "Shelly", "Glittery", "Sparkling", "Muddy", "Sandy", "Chalky", "Slaty", "Grainy", "Lumpy", "Cloudy", "Misty", "Dewy"];
  const nouns = ["Pebbles", "Boulder", "Cobble", "Gravel", "Slate", "Chip", "Flint", "Cairn", "Shale", "Agate", "Pumice", "Quartz", "Basalt", "Granite", "Marble", "Jasper", "Onyx", "Opal", "Topaz", "Beryl"];
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
}

function createSnailRecord(parentAId?: number, parentBId?: number) {
  const rockType = pickWeightedRandom(ROCK_TYPES);
  const mineral = assignMineralForRock(rockType);
  const bodyColor = SNAIL_BODY_COLORS[Math.floor(Math.random() * SNAIL_BODY_COLORS.length)];

  return {
    playerId: 1,
    name: generateSnailName(),
    rockType: rockType.name,
    rarity: rockType.rarity,
    shellColor: rockType.shellColor,
    bodyColor,
    crystalMineralType: mineral.name,
    crystalMineralColor: mineral.color,
    happiness: 80,
    hunger: 80,
    thirst: 80,
    energy: 80,
    calcium: 60,
    crystalCount: 0,
    isAsleep: false,
    parentAId: parentAId ?? null,
    parentBId: parentBId ?? null,
  };
}

router.post("/gacha/pull", async (req, res) => {
  const { pullCount } = req.body ?? {};
  const cost = PULL_COSTS[pullCount as number];
  if (!cost) return res.status(400).json({ error: "pullCount must be 1 or 10" });

  const player = await getOrCreatePlayer();
  if (player.gems < cost) {
    return res.status(400).json({ error: `Not enough gems. You have ${player.gems}, need ${cost}` });
  }

  const count = pullCount as number;
  const records = Array.from({ length: count }, () => createSnailRecord());
  const inserted = await db.insert(snailsTable).values(records).returning();
  await db.update(playersTable).set({ gems: player.gems - cost }).where(eq(playersTable.id, 1));

  return res.json({
    snails: inserted.map(enrichSnail),
    gemsSpent: cost,
    newPlayerGems: player.gems - cost,
  });
});

export { createSnailRecord };
export default router;
