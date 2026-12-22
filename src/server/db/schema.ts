import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** PostgreSQL bytea column mapped to Node Buffer. */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
  toDriver(value: Buffer) {
    return value;
  },
  fromDriver(value: unknown) {
    return Buffer.isBuffer(value) ? value : Buffer.from(value as Uint8Array);
  },
});

export const trees = pgTable(
  "trees",
  {
    id: text("id").primaryKey(),
    ownerNameEnc: bytea("owner_name_enc").notNull(),
    ownerKeyHash: text("owner_key_hash").notNull(),
    unlockAt: timestamp("unlock_at", { withTimezone: true, mode: "date" }).notNull(),
    lang: text("lang").notNull().default("en"),
    occasion: text("occasion").notNull().default("navidad"),
    look: jsonb("look").$type<Record<string, unknown>>().notNull(),
    music: jsonb("music").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("trees_created_idx").on(t.createdAt.desc())],
);

export const gifts = pgTable(
  "gifts",
  {
    treeId: text("tree_id")
      .notNull()
      .references(() => trees.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    fromNameEnc: bytea("from_name_enc"),
    signed: boolean("signed").notNull().default(true),
    messageEnc: bytea("message_enc").notNull(),
    shape: text("shape").notNull(),
    material: text("material").notNull(),
    color: text("color").notNull(),
    ribbon: text("ribbon").notNull(),
    tokenHash: text("token_hash").notNull(),
    opened: boolean("opened").notNull().default(false),
    thanksEnc: bytea("thanks_enc"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.treeId, t.id] }),
    index("gifts_tree_created_idx").on(t.treeId, t.createdAt),
  ],
);

export const musicTracks = pgTable(
  "music_tracks",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    artist: text("artist"),
    fileName: text("file_name").notNull(),
    fileHash: text("file_hash").notNull().unique(),
    uploadthingKey: text("uploadthing_key").notNull().unique(),
    url: text("url").notNull(),
    mimeType: text("mime_type").notNull().default("audio/mp4"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    durationSeconds: numeric("duration_seconds"),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [
    index("music_tracks_order_idx").on(t.active, t.sortOrder, t.createdAt),
    uniqueIndex("music_tracks_file_hash_idx").on(t.fileHash),
    // Trigram GIN indexes (pg_trgm) for fast fuzzy title / artist search.
    index("music_tracks_title_trgm_idx").using("gin", sql`lower(${t.title}) gin_trgm_ops`),
    index("music_tracks_artist_trgm_idx").using("gin", sql`lower(coalesce(${t.artist}, '')) gin_trgm_ops`),
  ],
);

export type TreeRow = typeof trees.$inferSelect;
export type GiftRow = typeof gifts.$inferSelect;
export type MusicTrackRow = typeof musicTracks.$inferSelect;
