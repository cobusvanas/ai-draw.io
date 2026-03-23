-- Create style_profiles table — standalone reusable visual style profiles
-- generated from mood board analysis, linkable to multiple render_templates.
CREATE TABLE IF NOT EXISTS "style_profiles" (
  "id"                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id"              uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "name"                 text NOT NULL DEFAULT 'Untitled Style Profile',
  "furniture_style"      text NOT NULL DEFAULT '',
  "material_palette"     text NOT NULL DEFAULT '',
  "colour_range"         text NOT NULL DEFAULT '',
  "spatial_density"      text NOT NULL DEFAULT 'moderate',
  "seed"                 integer NOT NULL DEFAULT 0,
  "raw_prompt_fragment"  text NOT NULL DEFAULT '',
  "moodboard_urls"       jsonb NOT NULL DEFAULT '[]',
  "created_at"           timestamp NOT NULL DEFAULT now(),
  "updated_at"           timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint

-- Add optional FK from render_templates to style_profiles
ALTER TABLE "render_templates"
  ADD COLUMN IF NOT EXISTS "style_profile_id" uuid REFERENCES "style_profiles"("id") ON DELETE SET NULL;
