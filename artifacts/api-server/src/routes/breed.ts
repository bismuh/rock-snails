import { Router } from "express";
import { db, playersTable, snailsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getOrCreatePlayer } from "./player";
import { ROCK_TYPES, MINERALS, SNAIL_BODY_COLORS } from "../lib/gameData";
import { enrichSnail } from "./snails";

const router = Router();

const BREED_COST = 50;
const BREED_COOLDOWN_HOURS = 6;

function mixColors(colorA: string, colorB: string): string {
  const parse = (hex: string) => {
    const h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const [r1, g1, b1] = parse(colorA);
  const [r2, g2, b2] = parse(colorB);
  const mix = (a: number, b: number) => Math.round(a * 0.5 + b * 0.5);
  const toHex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${toHex(mix(r1, r2))}${toHex(mix(g1, g2))}${toHex(mix(b1, b2))}`;
}

function generateOffspringName() {
  const prefixes = ["Jr.", "Little", "Tiny", "Young", "Baby", "Mini", "Wee"];
  const nouns = ["Pebble", "Stone", "Chip", "Flint", "Cobble", "Agate", "Speck", "Grit", "Morsel", "Sprout"];
  return `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`;
}

router.post("/breed", async (req, res) => {
  const { snailAId, snailBId } = req.body ?? {};
  if (!snailAId || !snailBId) return res.status(400).json({ error: "Both snailAId and snailBId are required" });
  if (snailAId === snailBId) return res.status(400).json({ error: "A snail cannot breed with itself" });

  const player = await getOrCreatePlayer();
  if (player.gems < BREED_COST) {
    return res.status(400).json({ error: `Not enough gems. Breeding costs ${BREED_COST} gems.` });
  }

  const [snailA] = await db.select().from(snailsTable).where(eq(snailsTable.id, snailAId));
  const [snailB] = await db.select().from(snailsTable).where(eq(snailsTable.id, snailBId));

  if (!snailA) return res.status(404).json({ error: `Snail ${snailAId} not found` });
  if (!snailB) return res.status(404).json({ error: `Snail ${snailBId} not found` });

  const now = new Date();
  if (snailA.breedCooldownUntil && snailA.breedCooldownUntil > now) {
    return res.status(400).json({ error: `${snailA.name} is still recovering from their last breeding` });
  }
  if (snailB.breedCooldownUntil && snailB.breedCooldownUntil > now) {
    return res.status(400).json({ error: `${snailB.name} is still recovering from their last breeding` });
  }

  const rarityWeight: Record<string, number> = { legendary: 4, rare: 3, uncommon: 2, common: 1 };
  const weightA = rarityWeight[snailA.rarity] ?? 1;
  const weightB = rarityWeight[snailB.rarity] ?? 1;
  const inheritFromA = Math.random() < weightA / (weightA + weightB);

  const inheritedParent = inheritFromA ? snailA : snailB;
  const rockTypeDef = ROCK_TYPES.find(r => r.name === inheritedParent.rockType);

  const bothRare = (snailA.rarity === "rare" || snailA.rarity === "legendary") && (snailB.rarity === "rare" || snailB.rarity === "legendary");
  let finalRockType = rockTypeDef;

  if (bothRare && Math.random() < 0.15) {
    const legendaries = ROCK_TYPES.filter(r => r.rarity === "legendary");
    finalRockType = legendaries[Math.floor(Math.random() * legendaries.length)];
  }

  const baseRock = finalRockType ?? ROCK_TYPES[0];
  const compatible = baseRock.compatibleMinerals;
  const mineralName = compatible[Math.floor(Math.random() * compatible.length)];
  const mineral = MINERALS.find(m => m.name === mineralName) ?? MINERALS[0];

  const shellColor = Math.random() < 0.3 ? mixColors(snailA.shellColor, snailB.shellColor) : baseRock.shellColor;
  const bodyColor = mixColors(snailA.bodyColor, snailB.bodyColor);

  const cooldownUntil = new Date(now.getTime() + BREED_COOLDOWN_HOURS * 60 * 60 * 1000);

  const [offspring] = await db.insert(snailsTable).values({
    playerId: 1,
    name: generateOffspringName(),
    rockType: baseRock.name,
    rarity: baseRock.rarity,
    shellColor,
    bodyColor,
    crystalMineralType: mineral.name,
    crystalMineralColor: mineral.color,
    happiness: 80,
    hunger: 80,
    thirst: 80,
    energy: 100,
    calcium: 70,
    crystalCount: 0,
    isAsleep: false,
    parentAId: snailA.id,
    parentBId: snailB.id,
  }).returning();

  await db.update(snailsTable).set({ breedCooldownUntil: cooldownUntil }).where(eq(snailsTable.id, snailA.id));
  await db.update(snailsTable).set({ breedCooldownUntil: cooldownUntil }).where(eq(snailsTable.id, snailB.id));
  await db.update(playersTable).set({ gems: player.gems - BREED_COST }).where(eq(playersTable.id, 1));

  return res.json({
    offspring: enrichSnail(offspring),
    gemsSpent: BREED_COST,
    newPlayerGems: player.gems - BREED_COST,
  });
});

export default router;
