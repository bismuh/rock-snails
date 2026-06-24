import { pgTable, serial, integer, text, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const snailsTable = pgTable("snails", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").notNull().default(1),
  name: text("name").notNull(),
  rockType: text("rock_type").notNull(),
  rarity: text("rarity").notNull().default("common"),
  shellColor: text("shell_color").notNull().default("#8B7355"),
  bodyColor: text("body_color").notNull().default("#C4A882"),
  crystalMineralType: text("crystal_mineral_type").notNull().default("Quartz"),
  crystalMineralColor: text("crystal_mineral_color").notNull().default("#E8E8F0"),
  happiness: real("happiness").notNull().default(80),
  hunger: real("hunger").notNull().default(80),
  thirst: real("thirst").notNull().default(80),
  energy: real("energy").notNull().default(80),
  calcium: real("calcium").notNull().default(80),
  crystalCount: integer("crystal_count").notNull().default(0),
  isAsleep: boolean("is_asleep").notNull().default(false),
  isListed: boolean("is_listed").notNull().default(false),
  listingPrice: integer("listing_price"),
  lastFedAt: timestamp("last_fed_at"),
  lastMistedAt: timestamp("last_misted_at"),
  lastHarvestedAt: timestamp("last_harvested_at"),
  lastInteractedAt: timestamp("last_interacted_at"),
  breedCooldownUntil: timestamp("breed_cooldown_until"),
  parentAId: integer("parent_a_id"),
  parentBId: integer("parent_b_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSnailSchema = createInsertSchema(snailsTable).omit({ id: true, createdAt: true });
export type InsertSnail = z.infer<typeof insertSnailSchema>;
export type Snail = typeof snailsTable.$inferSelect;
