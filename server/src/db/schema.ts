import { pgTable, pgEnum, text, timestamp, uuid, jsonb, integer } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id:            uuid('id').defaultRandom().primaryKey(),
  email:         text('email').notNull().unique(),
  name:          text('name').notNull(),
  password:      text('password'),
  googleId:      text('google_id').unique(),
  avatar:        text('avatar'),
  role:          text('role').notNull().default('user'),
  emailVerified: timestamp('email_verified'),
  createdAt:     timestamp('created_at').notNull().defaultNow(),
  updatedAt:     timestamp('updated_at').notNull().defaultNow(),
});

export const diagrams = pgTable('diagrams', {
  id:        uuid('id').defaultRandom().primaryKey(),
  userId:    uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name:      text('name').notNull().default('Untitled Diagram'),
  data:      jsonb('data').notNull().default('{}'),
  thumbnail: text('thumbnail'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type User       = typeof users.$inferSelect;
export type NewUser    = typeof users.$inferInsert;
export type Diagram    = typeof diagrams.$inferSelect;
export type NewDiagram = typeof diagrams.$inferInsert;

// ─── Interior Render Templates ────────────────────────────────────────────────
// Replaces the old `prompt_profiles` / `profile_mode` enum system.
// Each template is a fully-structured interior rendering specification:
//   space type → material palette → lighting → camera → design style → render controls

export const generationStatusEnum = pgEnum('generation_status', [
  'pending',
  'compiling',
  'generating',
  'completed',
  'failed',
]);

export const renderTemplates = pgTable('render_templates', {
  id:           uuid('id').defaultRandom().primaryKey(),
  userId:       uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name:         text('name').notNull().default('Untitled Template'),
  description:  text('description'),
  /**
   * Structured rendering specification — shape: RenderTemplateFields.
   * Stored as JSONB so the field schema evolves without DB migrations.
   */
  fields:       jsonb('fields').notNull().default('{}'),
  /**
   * Optional layout input URLs (uploaded via presigned URL pattern).
   * Wireframe / floorplan / depth map provide spatial context to Gemini
   * during prompt orchestration and serve as visual reference in the UI.
   */
  wireframeUrl: text('wireframe_url'),
  floorplanUrl: text('floorplan_url'),
  depthMapUrl:  text('depth_map_url'),
  createdAt:    timestamp('created_at').notNull().defaultNow(),
  updatedAt:    timestamp('updated_at').notNull().defaultNow(),
});

export const generationJobs = pgTable('generation_jobs', {
  id:             uuid('id').defaultRandom().primaryKey(),
  userId:         uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  profileId:      uuid('profile_id').references(() => renderTemplates.id, { onDelete: 'set null' }),
  status:         generationStatusEnum('status').notNull().default('pending'),
  compiledPrompt: text('compiled_prompt'),
  negativePrompt: text('negative_prompt'),
  imageUrl:       text('image_url'),
  imageKey:       text('image_key'),
  fieldsSnapshot: jsonb('fields_snapshot').notNull().default('{}'),
  /**
   * Seed captured at render time.
   * Sourced from fields.seed — stored as its own column so it is
   * queryable without parsing the JSONB snapshot.
   */
  seed:              integer('seed'),
  /**
   * RenderPlan schema version at the time of generation (e.g. '1.0').
   * Allows identifying which pipeline version produced a given output.
   */
  renderPlanVersion: text('render_plan_version'),
  /**
   * Resolved PBR material specs at render time.
   * Stores the full material mapping (floor, walls, ceiling, counter, etc.)
   * so renders can be reproduced or diffed without re-running the pipeline.
   * Shape: RenderPlanMaterials (from promptOrchestrator/types.ts).
   */
  materialMapping:   jsonb('material_mapping'),
  errorMessage:      text('error_message'),
  durationMs:        integer('duration_ms'),
  createdAt:      timestamp('created_at').notNull().defaultNow(),
  updatedAt:      timestamp('updated_at').notNull().defaultNow(),
});

export type InteriorRenderTemplate    = typeof renderTemplates.$inferSelect;
export type NewInteriorRenderTemplate = typeof renderTemplates.$inferInsert;
export type GenerationJob             = typeof generationJobs.$inferSelect;
export type NewGenerationJob          = typeof generationJobs.$inferInsert;

// ─── Deprecated aliases ───────────────────────────────────────────────────────
/** @deprecated Use renderTemplates */
export const promptProfiles = renderTemplates;
/** @deprecated Use InteriorRenderTemplate */
export type PromptProfile    = InteriorRenderTemplate;
/** @deprecated Use NewInteriorRenderTemplate */
export type NewPromptProfile = NewInteriorRenderTemplate;
