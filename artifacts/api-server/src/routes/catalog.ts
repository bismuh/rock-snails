import { Router } from "express";
import { ROCK_TYPES, FOODS, MINERALS } from "../lib/gameData";

const router = Router();

router.get("/catalog/rock-types", (req, res) => {
  res.json(ROCK_TYPES.map(rt => ({
    id: rt.id,
    name: rt.name,
    category: rt.category,
    rarity: rt.rarity,
    gachaProbability: rt.gachaProbability,
    description: rt.description,
    shellColor: rt.shellColor,
    compatibleMinerals: rt.compatibleMinerals,
  })));
});

router.get("/catalog/foods", (req, res) => {
  res.json(FOODS);
});

router.get("/catalog/minerals", (req, res) => {
  res.json(MINERALS.map(m => ({
    name: m.name,
    color: m.color,
    rarity: m.rarity,
    gemsMultiplier: m.gemsMultiplier,
    growthRate: m.growthRate,
  })));
});

export default router;
