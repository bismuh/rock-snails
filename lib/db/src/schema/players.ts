import { pgTable, serial, integer, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const playersTable = pgTable("players", {
  id: serial("id").primaryKey(),
  playerKey: text("player_key").unique(),
  gems: integer("gems").notNull().default(500),
  totalHarvested: integer("total_harvested").notNull().default(0),
  foodInventory: jsonb("food_inventory").$type<Record<string, number>>(),
  mistSupplies: integer("mist_supplies").notNull().default(20),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPlayerSchema = createInsertSchema(playersTable).omit({ id: true, createdAt: true });
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof playersTable.$inferSelect;
