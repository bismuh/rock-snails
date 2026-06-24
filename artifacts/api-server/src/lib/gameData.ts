export interface RockType {
  id: string;
  name: string;
  category: "igneous" | "sedimentary" | "metamorphic";
  rarity: "common" | "uncommon" | "rare" | "legendary";
  gachaProbability: number;
  description: string;
  shellColor: string;
  compatibleMinerals: string[];
}

export interface MineralType {
  name: string;
  color: string;
  rarity: "common" | "uncommon" | "rare" | "legendary";
  gemsMultiplier: number;
  /** Fraction of growth rate vs common (1.0). Rarer = slower. */
  growthRate: number;
}

export interface FoodItem {
  id: number;
  name: string;
  description: string;
  hungerRestore: number;
  calciumBonus: number;
  happinessBonus: number;
  biologyNote: string;
}

export const ROCK_TYPES: RockType[] = [
  { id: "granite", name: "Granite", category: "igneous", rarity: "common", gachaProbability: 0.12, description: "The most abundant intrusive igneous rock, speckled with quartz and feldspar.", shellColor: "#C0A98E", compatibleMinerals: ["Quartz", "Feldspar", "Mica"] },
  { id: "basalt", name: "Basalt", category: "igneous", rarity: "common", gachaProbability: 0.12, description: "Fine-grained, dark volcanic rock that forms much of the ocean floor.", shellColor: "#4A4A52", compatibleMinerals: ["Pyrite", "Calcite", "Olivine"] },
  { id: "sandstone", name: "Sandstone", category: "sedimentary", rarity: "common", gachaProbability: 0.10, description: "Warm-hued rock formed from compressed sand grains, often showing beautiful layers.", shellColor: "#D4956A", compatibleMinerals: ["Quartz", "Calcite", "Agate"] },
  { id: "limestone", name: "Limestone", category: "sedimentary", rarity: "common", gachaProbability: 0.10, description: "Pale sedimentary rock composed mostly of calcium carbonate from ancient sea life.", shellColor: "#E8DCCC", compatibleMinerals: ["Calcite", "Aragonite", "Quartz"] },
  { id: "shale", name: "Shale", category: "sedimentary", rarity: "common", gachaProbability: 0.08, description: "Fine-grained sedimentary rock formed from compacted mud and clay.", shellColor: "#7A7A8C", compatibleMinerals: ["Pyrite", "Calcite", "Mica"] },
  { id: "chalk", name: "Chalk", category: "sedimentary", rarity: "common", gachaProbability: 0.08, description: "A soft white limestone made of microscopic shells of plankton.", shellColor: "#F5F0E8", compatibleMinerals: ["Calcite", "Flint", "Pyrite"] },
  { id: "marble", name: "Marble", category: "metamorphic", rarity: "uncommon", gachaProbability: 0.05, description: "Recrystallized limestone with swirling veins of color — nature's own artwork.", shellColor: "#EDE8DF", compatibleMinerals: ["Calcite", "Tourmaline", "Garnet"] },
  { id: "quartzite", name: "Quartzite", category: "metamorphic", rarity: "uncommon", gachaProbability: 0.05, description: "Extremely hard metamorphic rock formed from sandstone, pure white to pink.", shellColor: "#F2E8E0", compatibleMinerals: ["Quartz", "Garnet", "Topaz"] },
  { id: "slate", name: "Slate", category: "metamorphic", rarity: "uncommon", gachaProbability: 0.05, description: "Fine-grained metamorphic rock that splits into thin, flat layers.", shellColor: "#5C6672", compatibleMinerals: ["Pyrite", "Garnet", "Mica"] },
  { id: "schist", name: "Schist", category: "metamorphic", rarity: "uncommon", gachaProbability: 0.035, description: "Glittery, medium-grade metamorphic rock abundant with mica flakes.", shellColor: "#8C8070", compatibleMinerals: ["Mica", "Garnet", "Tourmaline"] },
  { id: "obsidian", name: "Obsidian", category: "igneous", rarity: "uncommon", gachaProbability: 0.05, description: "Volcanic glass formed from rapidly cooling lava — mirror-smooth and jet-black.", shellColor: "#1C1C2E", compatibleMinerals: ["Quartz", "Amethyst", "Tourmaline"] },
  { id: "gneiss", name: "Gneiss", category: "metamorphic", rarity: "uncommon", gachaProbability: 0.035, description: "Banded high-grade metamorphic rock with dramatic light and dark striping.", shellColor: "#A89880", compatibleMinerals: ["Feldspar", "Mica", "Garnet"] },
  { id: "diorite", name: "Diorite", category: "igneous", rarity: "rare", gachaProbability: 0.02, description: "Salt-and-pepper intrusive rock prized in ancient Egypt for carving statues.", shellColor: "#8C8C96", compatibleMinerals: ["Tourmaline", "Garnet", "Beryl"] },
  { id: "gabbro", name: "Gabbro", category: "igneous", rarity: "rare", gachaProbability: 0.02, description: "Coarse-grained dark intrusive rock that forms the base of oceanic crust.", shellColor: "#2A3040", compatibleMinerals: ["Garnet", "Pyroxene", "Tourmaline"] },
  { id: "rhyolite", name: "Rhyolite", category: "igneous", rarity: "rare", gachaProbability: 0.02, description: "Fine-grained volcanic rock with the same composition as granite, often streaked with pink.", shellColor: "#D4A0A0", compatibleMinerals: ["Quartz", "Topaz", "Beryl"] },
  { id: "pegmatite", name: "Pegmatite", category: "igneous", rarity: "rare", gachaProbability: 0.02, description: "Exceptionally coarse igneous rock — the source of many gem minerals.", shellColor: "#B8A8C8", compatibleMinerals: ["Beryl", "Tourmaline", "Topaz"] },
  { id: "pumice", name: "Pumice", category: "igneous", rarity: "rare", gachaProbability: 0.02, description: "Frothy volcanic glass so porous it floats on water, formed in explosive eruptions.", shellColor: "#C8C8C0", compatibleMinerals: ["Quartz", "Feldspar", "Calcite"] },
  { id: "tuff", name: "Tuff", category: "igneous", rarity: "rare", gachaProbability: 0.02, description: "Rock formed from volcanic ash compacted over time, light and often layered.", shellColor: "#B0A898", compatibleMinerals: ["Calcite", "Quartz", "Amethyst"] },
  { id: "kimberlite", name: "Kimberlite", category: "igneous", rarity: "legendary", gachaProbability: 0.01, description: "Rare volcanic rock and the primary source of diamonds — formed deep in the mantle.", shellColor: "#3D2B4A", compatibleMinerals: ["Diamond", "Garnet", "Ruby"] },
  { id: "komatiite", name: "Komatiite", category: "igneous", rarity: "legendary", gachaProbability: 0.005, description: "Ancient ultra-hot lava from early Earth — virtually nonexistent in the modern world.", shellColor: "#1A2E1A", compatibleMinerals: ["Ruby", "Sapphire", "Alexandrite"] },
  { id: "carbonatite", name: "Carbonatite", category: "igneous", rarity: "legendary", gachaProbability: 0.005, description: "Exceedingly rare igneous rock composed mostly of carbonate minerals.", shellColor: "#E8D0C0", compatibleMinerals: ["Benitoite", "Alexandrite", "Diamond"] },
  { id: "eclogite", name: "Eclogite", category: "metamorphic", rarity: "legendary", gachaProbability: 0.005, description: "A stunning red-green metamorphic rock formed at extreme pressure deep in Earth's crust.", shellColor: "#4A6840", compatibleMinerals: ["Garnet", "Sapphire", "Ruby"] },
  { id: "jadeitite", name: "Jadeitite", category: "metamorphic", rarity: "legendary", gachaProbability: 0.005, description: "The rarest jade — pure jadeite gemstone rock, sacred in many cultures for millennia.", shellColor: "#3A7A5A", compatibleMinerals: ["Sapphire", "Alexandrite", "Benitoite"] },
];

export const MINERALS: MineralType[] = [
  // Common — fast growth (1 crystal ~2h at 100% happiness), low gems
  { name: "Quartz",    color: "#E8E8F8", rarity: "common",    gemsMultiplier: 1.0, growthRate: 1.00 },
  { name: "Calcite",   color: "#F5F0E0", rarity: "common",    gemsMultiplier: 0.8, growthRate: 1.00 },
  { name: "Pyrite",    color: "#C8A830", rarity: "common",    gemsMultiplier: 1.2, growthRate: 0.90 },
  { name: "Mica",      color: "#D8D0C0", rarity: "common",    gemsMultiplier: 0.9, growthRate: 1.00 },
  { name: "Feldspar",  color: "#E0C8B8", rarity: "common",    gemsMultiplier: 0.8, growthRate: 1.00 },
  { name: "Olivine",   color: "#7A9A5A", rarity: "common",    gemsMultiplier: 1.0, growthRate: 0.95 },
  { name: "Aragonite", color: "#F8ECD8", rarity: "common",    gemsMultiplier: 0.9, growthRate: 1.00 },
  { name: "Pyroxene",  color: "#3A4830", rarity: "common",    gemsMultiplier: 0.9, growthRate: 0.95 },
  { name: "Flint",     color: "#8A8878", rarity: "common",    gemsMultiplier: 0.7, growthRate: 1.10 },
  // Uncommon — moderate growth (~4–5h), higher gems
  { name: "Amethyst",  color: "#9B5FCF", rarity: "uncommon",  gemsMultiplier: 2.0, growthRate: 0.50 },
  { name: "Malachite", color: "#3A9A5A", rarity: "uncommon",  gemsMultiplier: 1.8, growthRate: 0.55 },
  { name: "Azurite",   color: "#1A58B0", rarity: "uncommon",  gemsMultiplier: 1.9, growthRate: 0.52 },
  { name: "Agate",     color: "#C87840", rarity: "uncommon",  gemsMultiplier: 1.6, growthRate: 0.58 },
  { name: "Tourmaline",color: "#E0509A", rarity: "uncommon",  gemsMultiplier: 2.2, growthRate: 0.45 },
  { name: "Garnet",    color: "#8B2020", rarity: "uncommon",  gemsMultiplier: 2.0, growthRate: 0.50 },
  // Rare — slow growth (~8–12h), much higher gems
  { name: "Beryl",     color: "#5AC8B0", rarity: "rare",      gemsMultiplier: 4.0, growthRate: 0.22 },
  { name: "Topaz",     color: "#E8B040", rarity: "rare",      gemsMultiplier: 4.5, growthRate: 0.20 },
  { name: "Fluorite",  color: "#40C8D8", rarity: "rare",      gemsMultiplier: 3.5, growthRate: 0.25 },
  { name: "Rhodonite", color: "#CC6080", rarity: "rare",      gemsMultiplier: 3.8, growthRate: 0.23 },
  // Legendary — very slow growth (~20–30h), massive gems payoff
  { name: "Diamond",   color: "#F0F8FF", rarity: "legendary", gemsMultiplier: 15.0, growthRate: 0.08 },
  { name: "Ruby",      color: "#CC1030", rarity: "legendary", gemsMultiplier: 12.0, growthRate: 0.09 },
  { name: "Sapphire",  color: "#1830B0", rarity: "legendary", gemsMultiplier: 12.0, growthRate: 0.09 },
  { name: "Benitoite", color: "#1850E0", rarity: "legendary", gemsMultiplier: 20.0, growthRate: 0.06 },
  { name: "Alexandrite",color:"#4A8840", rarity: "legendary", gemsMultiplier: 18.0, growthRate: 0.07 },
];

export const FOODS: FoodItem[] = [
  { id: 1, name: "Algae", description: "Scraped from wet rocks and tank walls", hungerRestore: 25, calciumBonus: 8, happinessBonus: 5, biologyNote: "Snails are primary algae grazers in the wild, using their radula to scrape it off surfaces." },
  { id: 2, name: "Mushroom Pieces", description: "Small pieces of safe mushroom varieties", hungerRestore: 20, calciumBonus: 2, happinessBonus: 8, biologyNote: "Fungi are a major food source for land snails, especially in damp woodland environments." },
  { id: 3, name: "Rotting Leaves", description: "Decomposing leaf litter, a staple of the wild diet", hungerRestore: 30, calciumBonus: 3, happinessBonus: 3, biologyNote: "Decaying plant matter is the primary diet for many land snail species — they prefer leaves that have started to break down." },
  { id: 4, name: "Cucumber Slice", description: "Crisp and hydrating, a snail favorite", hungerRestore: 18, calciumBonus: 2, happinessBonus: 12, biologyNote: "High water content cucumbers are eagerly eaten by snails and help maintain their hydration." },
  { id: 5, name: "Carrot Bits", description: "Nutritious root vegetable pieces", hungerRestore: 22, calciumBonus: 5, happinessBonus: 7, biologyNote: "Root vegetables provide complex carbohydrates and trace minerals that supplement a snail's diet." },
  { id: 6, name: "Lettuce Leaf", description: "Soft leafy greens — a universal snail treat", hungerRestore: 20, calciumBonus: 2, happinessBonus: 10, biologyNote: "Leafy greens mimic the foliage snails graze on in the wild. Romaine is especially popular." },
  { id: 7, name: "Eggshell Powder", description: "Pure calcium supplement — critical for shell health", hungerRestore: 2, calciumBonus: 35, happinessBonus: 5, biologyNote: "Calcium is essential for shell growth and repair. Snails actively seek calcium-rich materials in nature." },
  { id: 8, name: "Cuttlebone", description: "Natural calcium carbonate from cuttlefish", hungerRestore: 1, calciumBonus: 40, happinessBonus: 3, biologyNote: "Beloved by snail keepers — snails will gnaw on cuttlebone for hours to absorb calcium." },
  { id: 9, name: "Bark Pieces", description: "Soft bark and wood pulp for fiber", hungerRestore: 12, calciumBonus: 1, happinessBonus: 4, biologyNote: "Snails chew bark to access fungal growth within and for cellulose fiber in their diet." },
  { id: 10, name: "Lichen", description: "Mineral-rich crust from rocks and trees", hungerRestore: 15, calciumBonus: 10, happinessBonus: 6, biologyNote: "Lichens are one of the oldest snail foods — rich in minerals absorbed from the rock substrate." },
];

export const SNAIL_BODY_COLORS = [
  "#C4A882", "#D4B896", "#B8906A", "#E8C8A0", "#A87850",
  "#D0B8A0", "#C8A07A", "#E0C0A8", "#B09068", "#D8C0A0",
];

// NPC trader names for marketplace
export const NPC_TRADERS = [
  "Petra Stonemoss", "Felix Quarry", "Olivia Shale", "Bruno Basalt",
  "Seraphina Flint", "Garnet Walsh", "Topaz Hendricks", "Obsidius Grey",
  "Marina Chalk", "Donovan Schist",
];

export function pickWeightedRandom<T extends { gachaProbability: number }>(items: T[]): T {
  const total = items.reduce((sum, item) => sum + item.gachaProbability, 0);
  let rand = Math.random() * total;
  for (const item of items) {
    rand -= item.gachaProbability;
    if (rand <= 0) return item;
  }
  return items[items.length - 1];
}

export function assignMineralForRock(rockType: RockType): MineralType {
  const compatible = rockType.compatibleMinerals;
  const mineralName = compatible[Math.floor(Math.random() * compatible.length)];
  return MINERALS.find(m => m.name === mineralName) ?? MINERALS[0];
}

export function computeHappiness(hunger: number, thirst: number, energy: number, calcium: number): number {
  return Math.round((hunger * 0.3 + thirst * 0.25 + energy * 0.25 + calcium * 0.2) * 10) / 10;
}

export function computeGemsPerHarvest(crystalCount: number, mineral: MineralType, happiness: number): number {
  const base = crystalCount * 10 * mineral.gemsMultiplier;
  const happinessMult = 0.5 + (happiness / 100) * 0.5;
  return Math.max(1, Math.round(base * happinessMult));
}

// Sell value based on both rock rarity and mineral rarity
export function computeSellValue(rockRarity: string, mineralRarity: string): number {
  const rockBase: Record<string, number> = { common: 15, uncommon: 35, rare: 90, legendary: 250 };
  const mineralBase: Record<string, number> = { common: 5, uncommon: 20, rare: 60, legendary: 180 };
  return (rockBase[rockRarity] ?? 15) + (mineralBase[mineralRarity] ?? 5);
}

export const MINUTES = 60 * 1000;

// Needs decay in ~15–25 real minutes. Crystal growth is 6× faster than real-time.
export function decayNeeds(snail: {
  hunger: number; thirst: number; energy: number;
  lastFedAt: Date | null; lastMistedAt: Date | null;
  lastInteractedAt: Date | null; isAsleep: boolean;
}) {
  const now = Date.now();
  let { hunger, thirst, energy } = snail;

  const fedAgo = snail.lastFedAt ? (now - snail.lastFedAt.getTime()) / MINUTES : 25;
  const mistedAgo = snail.lastMistedAt ? (now - snail.lastMistedAt.getTime()) / MINUTES : 20;
  const interactedAgo = snail.lastInteractedAt ? (now - snail.lastInteractedAt.getTime()) / MINUTES : 25;

  // Hunger drains from 80→0 in 25 minutes; thirst in 20 minutes
  hunger = Math.max(0, 80 - (fedAgo / 25) * 80);
  thirst = Math.max(0, 80 - (mistedAgo / 20) * 80);
  if (snail.isAsleep) {
    energy = Math.min(100, energy + (interactedAgo / 15) * 20);
  } else {
    energy = Math.max(0, 80 - (interactedAgo / 20) * 30);
  }

  return { hunger, thirst, energy };
}

export function computeCrystals(
  happiness: number,
  createdAt: Date,
  lastHarvestAt: Date | null,
  mineralGrowthRate = 1.0,
): { crystalCount: number; crystalProgress: number; crystalReadyToHarvest: boolean } {
  const baseline = lastHarvestAt ?? createdAt;
  const hoursElapsed = (Date.now() - baseline.getTime()) / (60 * 60 * 1000);
  // Base: 1 crystal per ~20 minutes at 100% happiness for common minerals (6× faster than original).
  // Rarer minerals multiply this down (e.g. legendary growthRate=0.08 → ~4h per crystal).
  const happinessFactor = (happiness / 100) * 3.0;
  const rawCrystals = hoursElapsed * happinessFactor * mineralGrowthRate;
  const crystalCount = Math.min(Math.floor(rawCrystals), 10);
  const crystalProgress = rawCrystals < 10 ? rawCrystals - Math.floor(rawCrystals) : 1;
  return { crystalCount, crystalProgress: Math.round(crystalProgress * 100) / 100, crystalReadyToHarvest: crystalCount >= 3 };
}
