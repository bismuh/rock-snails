import { Router } from "express";
import { ROCK_TYPES, FOODS } from "../lib/gameData";

const router = Router();

router.get("/catalog/rock-types", (req, res) => {
  res.json(ROCK_TYPES.map(rt => ({
    id: rt.id,
    name: rt.name,
    category: rt.category,
    rarity: rt.rarity,
    gachaProbability: rt.gachaProbability,
    description: rt.description,
    compatibleMinerals: rt.compatibleMinerals,
  })));
});

router.get("/catalog/foods", (req, res) => {
  res.json(FOODS);
});

export default router;
