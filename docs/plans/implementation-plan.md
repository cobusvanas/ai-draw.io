# Implementation Plan

> Derived from Phase 1 research. All file paths verified against actual codebase.

---

## PATH CORRECTIONS vs. WORKBOOK

| Workbook says | Actual path |
|---|---|
| `server/src/handlers/profiles/analyseMoodboard.ts` | `server/src/functions/profiles/analyseMoodboard.ts` |
| `server/src/handlers/jobs/correct.ts` | `server/src/functions/jobs/correct.ts` |
| "Add section in FormPanel.tsx" | Add section in `ProjectBuilderPage.tsx` (formContent block) |

---

## Feature A — Style Profile System

### A1. New type: StyleProfile

**File:** `server/src/types/profiles.ts`

Add after the existing types (before the `ProfileFields` alias):
```typescript
export interface StyleProfile {
  furniture_style: string;
  material_palette: string;
  colour_range: string;
  spatial_density: 'sparse' | 'moderate' | 'layered';
  seed: number;
  raw_prompt_fragment: string;
}
```

Add to `RenderTemplateFields` interface:
```typescript
styleProfile?: StyleProfile;
```

No DB migration needed — `fields` column is JSONB.

**Mirror in client:** `client/src/services/profileService.ts`
— this file contains the client-side `RenderTemplateFields` type (verify location before adding).

### A2. analyseMoodboard Lambda

**New file:** `server/src/functions/profiles/analyseMoodboard.ts`
**Route:** `POST /profiles/{id}/analyse-moodboard`

Pattern to follow: `server/src/functions/profiles/generate.ts`
Gemini multimodal pattern: `server/src/services/promptOrchestrator/pipeline/layoutAnalyzer.ts`
Gemini client: `server/src/services/gemini/client.ts`

**Steps:**
1. Auth check via `getAuthUser(event)`
2. Load `renderTemplates` by id + userId (ownership check)
3. Parse body: `{ imageUrls: string[] }` — validate array, length 3–10
4. Call Gemini 2.5 Flash (`callGemini()` from `gemini/client.ts`) with all images as inline parts
   - Use system instruction (see Gemini prompt below)
   - Strip accidental ``` fences before JSON.parse
5. Generate `seed = Math.floor(Math.random() * 99999)`
6. Compose `raw_prompt_fragment`:
   `"{furniture_style}. {material_palette}. {colour_range}. {spatial_density} spatial arrangement."`
7. Return full `StyleProfile` object (do NOT save to DB — client saves via PUT /profiles/{id})

**Gemini system instruction:**
```
You are an interior design style analyser. Analyse these mood board images and return ONLY
a valid JSON object with no preamble, no markdown fences, no explanation. Return exactly
this shape:
{
  "furniture_style": "<max 20 words — forms, era, weight, silhouette>",
  "material_palette": "<max 20 words — surfaces, finishes, textures>",
  "colour_range": "<max 15 words — dominant tones and accents>",
  "spatial_density": "<one of exactly: sparse | moderate | layered>"
}
```

**Gemini call approach:**
Use `callGemini()` from `server/src/services/gemini/client.ts`.
Pass images as inline data parts alongside the text prompt.
(Same multimodal pattern as `layoutAnalyzer.ts` which uses `callGeminiWithImage()`.)

**Response shape:** `StyleProfile` object (sans DB record wrapping).

**serverless.yml entry:**
```yaml
analyseMoodboard:
  handler: src/functions/profiles/analyseMoodboard.handler
  timeout: 40
  events:
    - http:
        path: /profiles/{id}/analyse-moodboard
        method: post
        cors: true
```

### A3. profileService.ts additions (client)

**File:** `client/src/services/profileService.ts`

Add `StyleProfile` type (mirror of server type).
Add `analyseMoodboard()` function:
```typescript
export async function analyseMoodboard(
  profileId: string,
  imageUrls: string[]
): Promise<StyleProfile> {
  return authedRequest(`/profiles/${profileId}/analyse-moodboard`, {
    method: 'POST',
    body: JSON.stringify({ imageUrls }),
  });
}
```

### A4. StyleProfileSection component

**New file:** `client/src/components/project-builder/sections/StyleProfileSection.tsx`

**Props:**
```typescript
interface StyleProfileSectionProps {
  profileId: string;
  existingStyleProfile?: StyleProfile;
  onProfileSaved: (profile: StyleProfile) => void;
}
```

**Local state:**
- `uploadedUrls: string[]` — S3 URLs after upload
- `uploadingIndex: number | null` — which image slot is uploading (for per-image progress)
- `isAnalysing: boolean`
- `analysisError: string | null`
- `draftProfile: StyleProfile | null`
- `isSaving: boolean`
- `saveError: string | null`

**Upload approach:** Call `useFileUpload()` once. Call `uploadFile()` in sequence for each
selected file. Track per-file state via the `uploadedUrls` array index.

**Section layout:**
1. Header row: "Style profile" label + optional "Profile active" green badge
2. Multi-file input (`accept="image/*"` + `multiple`) → on change, upload each file in sequence
3. 3-column thumbnail grid with remove (×) button per image
4. "Analyse mood board" button — disabled when `uploadedUrls.length < 3 || isAnalysing`
5. Profile result card (when `draftProfile` is not null):
   - 4 editable fields (furniture_style, material_palette, colour_range, spatial_density dropdown)
   - Read-only `raw_prompt_fragment` preview (recomputed reactively from the 4 fields)
   - "Save profile to project" button → calls `profileService.update(profileId, { fields: { ...existingFields, styleProfile: draftProfile } })`
6. Pre-populate from `existingStyleProfile` on mount

**Reactive prompt fragment formula:**
```
`${furniture_style}. ${material_palette}. ${colour_range}. ${spatial_density} spatial arrangement.`
```

**Tailwind aesthetic:** Match `StyleSelectorSection.tsx` dark classes.

### A5. Wiring StyleProfileSection into ProjectBuilderPage.tsx

**File:** `client/src/components/project-builder/ProjectBuilderPage.tsx`

Insert `StyleProfileSection` in `formContent` between `LayoutUploadSection` (section 2)
and `StyleSelectorSection` (section 3):
```tsx
{/* 2.5 Style Profile */}
<SectionWrapper label="Style Profile" collapsible defaultOpen>
  <StyleProfileSection
    profileId={profileId!}
    existingStyleProfile={state.fields.styleProfile}
    onProfileSaved={(profile) =>
      dispatch({ type: 'SET_FIELDS', payload: { styleProfile: profile } })
    }
  />
</SectionWrapper>
```

Uses the existing `SET_FIELDS` reducer action — no new action type needed.

### A6. Inject style profile into render pipeline

**File:** `server/src/functions/profiles/generate.ts`

**A6a — Seed injection (lines 95–98):**
Replace current seed resolution with:
```typescript
const profileSeed = (fields as RenderTemplateFields & { styleProfile?: { seed?: number } })
  .styleProfile?.seed;
const seed: number | null =
  profileSeed != null ? profileSeed
  : 'seed' in body ? (typeof body.seed === 'number' ? body.seed : null)
  : typeof fields.seed === 'number' ? fields.seed
  : null;
```

**A6b — Prompt fragment injection (after orchestration, before generateImageWithGemini):**
After `orchestration = await orchestratePrompt(...)` and before the `generateImageWithGemini` call:
```typescript
const profileFragment = fields?.styleProfile?.raw_prompt_fragment;
const imagePrompt = profileFragment
  ? `${profileFragment} ${orchestration.finalPrompt}`
  : orchestration.finalPrompt;
```
Replace `orchestration.finalPrompt` with `imagePrompt` in the `generateImageWithGemini` call.
Also update `compiledPrompt` stored on the job to use `imagePrompt` (so logs show the full prompt).

---

## Feature B — Element Correction (Inpainting)

### B1. DB migration

**File to create:** `server/src/db/migrations/0001_correction_support.sql`

Note: Drizzle migrations are numbered sequentially. The next after `0000_clever_brood.sql` is `0001_*.sql`.

```sql
-- Add 'correction' to generation_status enum
ALTER TYPE "public"."generation_status" ADD VALUE IF NOT EXISTS 'correction';--> statement-breakpoint

-- Add parent_job_id to generation_jobs (self-referencing FK)
ALTER TABLE "generation_jobs"
  ADD COLUMN IF NOT EXISTS "parent_job_id" uuid;--> statement-breakpoint

DO $$ BEGIN
  ALTER TABLE "generation_jobs"
    ADD CONSTRAINT "generation_jobs_parent_job_id_fk"
    FOREIGN KEY ("parent_job_id")
    REFERENCES "public"."generation_jobs"("id")
    ON DELETE SET NULL ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
```

**Schema.ts changes:**
1. Add `'correction'` to `generationStatusEnum` pgEnum array
2. Add `parentJobId: uuid('parent_job_id').references(() => generationJobs.id, { onDelete: 'set null' })`
   to `generationJobs` table definition

Run: `npm run db:migrate --workspace=server`

### B2. editImageWithGemini wrapper

**File:** `server/src/services/gemini/imageGenerator.ts`

No editImageWithGemini exists. Add it after `generateImageWithGemini`.

**SDK:** `@google/genai` v1.43. Uses `GoogleGenAI` singleton (`getClient()`).
**Model:** `GEMINI_IMAGE_MODEL` = `'gemini-2.5-flash-image'`

**Approach:** Pass base image + mask + instruction as content parts to `generateContent`
with `responseModalities: ['IMAGE']`. This uses Gemini's image editing capability by providing
visual context (base + mask) alongside an instruction prompt.

```typescript
export async function editImageWithGemini(
  baseImageUrl: string,
  maskBase64: string,
  prompt: string,
  options: {
    seed?: number;
    strength?: number;
    editMode?: string;
  } = {}
): Promise<{ imageBase64: string; mimeType: string }>
```

Implementation:
1. Fetch `baseImageUrl` → base64 via `fetchImageAsBase64()` (already imported)
2. Build content parts: `[{ text: prompt }, { inlineData: base image }, { inlineData: mask }]`
3. Call `client.models.generateContent({ model: GEMINI_IMAGE_MODEL, contents: [{ parts }], config: { responseModalities: ['IMAGE'] } })`
4. Extract `imageBytes` from response parts
5. Return `{ imageBase64: imageBytes, mimeType: 'image/png' }`
6. Throw `GeminiImageContentFilterError` on safety block, `GeminiImageError` on other failures

### B3. correct.ts handler

**New file:** `server/src/functions/jobs/correct.ts`
**Route:** `POST /jobs/{id}/correct`

Pattern to follow: `server/src/functions/profiles/generate.ts` + `server/src/functions/jobs/get.ts`

**Steps:**
1. `getAuthUser(event)` — 401 if missing
2. Load `generationJobs` by `event.pathParameters.id` with userId ownership check — 404 if missing
3. Verify `job.status === 'completed'` — 422 if not
4. Parse body: `{ mask_image, instruction, reference_image?, strength }`
5. Clamp `strength = Math.min(0.95, Math.max(0.40, strength))`
6. Load render template via `job.profileId` → extract `fields.styleProfile`
7. **Feather mask:**
   - Decode `mask_image` base64 → Buffer
   - `sharp` not in package.json → add: `npm install sharp --workspace=server`
   - `const feathered = await sharp(buffer).blur(12).toBuffer()`
   - Re-encode: `feathered.toString('base64')`
8. **Reference image style (optional):**
   - If `reference_image` provided, call Gemini text+vision:
     - System: "Describe the furniture or object style in this image in 20 words or less. Return only the description, no preamble."
     - Parse response text → `styleDescriptor`
     - Append: `instruction = instruction + '. Style reference: ' + styleDescriptor`
9. **Compose correction prompt:**
   - `const fragment = fields?.styleProfile?.raw_prompt_fragment`
   - `correctionPrompt = fragment ? fragment + ' ' + instruction : instruction`
10. **Call editImageWithGemini:**
    ```typescript
    const { imageBase64 } = await editImageWithGemini(
      job.imageUrl!,
      featheredMaskBase64,
      correctionPrompt,
      {
        seed: fields?.styleProfile?.seed ?? job.seed ?? undefined,
        strength,
        editMode: 'inpaint_insertion',
      }
    )
    ```
11. **Upload to S3:** Convert base64 → Buffer → `uploadImageBuffer(buffer, opts)`
    (follow same pattern as generate.ts, same storage module)
12. **Insert new job row:**
    ```typescript
    db.insert(generationJobs).values({
      userId:         job.userId,
      profileId:      job.profileId,
      status:         'correction',
      parentJobId:    job.id,
      compiledPrompt: correctionPrompt,
      imageUrl:       newImageUrl,
      imageKey:       newImageKey,
      seed:           resolvedSeed,
      fieldsSnapshot: job.fieldsSnapshot,
    }).returning()
    ```
13. Return new job object

**Daily limit:** NOT applied. Corrections are edits, not new renders.

**serverless.yml entry:**
```yaml
correctJob:
  handler: src/functions/jobs/correct.handler
  timeout: 60
  events:
    - http:
        path: /jobs/{id}/correct
        method: post
        cors: true
```

### B4. correctJob client function

**File:** `client/src/services/profileService.ts`

Add `GenerationJob` type import if not present (mirrors server DB type).
Add:
```typescript
export async function correctJob(
  jobId: string,
  payload: {
    mask_image: string;
    instruction: string;
    reference_image?: string;
    strength: number;
  }
): Promise<GenerationJob> {
  return authedRequest(`/jobs/${jobId}/correct`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
```

### B5. CorrectionPanel component

**New file:** `client/src/components/project-builder/output/CorrectionPanel.tsx`

**Props:**
```typescript
interface CorrectionPanelProps {
  jobId: string;
  imageUrl: string;
  profileId: string;
  onCorrectionComplete: (newJob: GenerationJob) => void;
  onClose: () => void;
}
```

**Canvas implementation:**
- Container `div` with `position: relative`
- `<img>` background at 100% width
- `<canvas>` positioned absolute, 100% width/height over image
- On mount: set canvas dimensions to match image natural size, add resize observer
- Mouse events: `mousedown` → start drawing; `mousemove` → draw if mousedown; `mouseup` → stop
- Brush: `ctx.fillStyle = 'rgba(255, 90, 30, 0.45)'`, `ctx.globalCompositeOperation = 'source-over'`, filled circle at cursor
- Erase: same but `globalCompositeOperation = 'destination-out'`
- `hasMask` state: track via `getImageData` → check if any non-transparent pixel exists
- Export: `canvas.toDataURL('image/png')` → strip data URL prefix → raw base64

**Controls:**
- Tool toggle: "Brush" | "Erase" buttons
- Brush size slider: min 10, max 60, default 28
- Inpaint strength slider: min 40, max 95, default 72, step 1
- Reference image: single file input → `FileReader.readAsDataURL` → strip prefix → store base64
- Instruction text input (required)
- "Cancel" + "Apply correction" buttons

**Submit flow:**
1. Validate hasMask + instruction non-empty → show inline errors
2. Export canvas base64
3. Call `correctJob(jobId, { mask_image, instruction, reference_image?, strength })`
4. On success: `onCorrectionComplete(newJob)`
5. On error: show inline, re-enable

**Aesthetic:** Match `RenderOutput.tsx` dark Tailwind classes.

### B6. RenderOutput.tsx changes

**File:** `client/src/components/project-builder/output/RenderOutput.tsx`

Add local state: `const [correctionOpen, setCorrectionOpen] = useState(false)`

Add props: `profileId: string`, `jobId?: string` — needed for CorrectionPanel

After metadata chips row, add:
```tsx
{result.imageUrl && (
  <button
    onClick={() => setCorrectionOpen(true)}
    className="..."
  >
    Correct element
  </button>
)}
{correctionOpen && result.imageUrl && (
  <CorrectionPanel
    jobId={jobId!}
    imageUrl={result.imageUrl}
    profileId={profileId}
    onCorrectionComplete={(newJob) => {
      // Update displayed imageUrl — parent or local state update
      setCorrectionOpen(false);
    }}
    onClose={() => setCorrectionOpen(false)}
  />
)}
```

Note: `RenderOutput` currently only accepts `{ result }`. We'll need to add `profileId` and
`jobId` props, which means updating the caller (`OutputPanel.tsx`) to pass them through.

---

## Sharp dependency

`sharp` is not in `server/package.json`. Before Phase 8:
```bash
npm install sharp --workspace=server
npm install --save-dev @types/node --workspace=server  # already present
```

Check `serverless.yml` for bundler config — if `esbuild` externals are configured,
add `sharp` to the externals list and ensure the Lambda layer or bundler handles native binaries.

---

## File change summary

| File | Change |
|---|---|
| `server/src/types/profiles.ts` | Add `StyleProfile` interface + `styleProfile?` field |
| `client/src/services/profileService.ts` | Add `StyleProfile` type + `analyseMoodboard()` + `correctJob()` |
| `server/src/db/schema.ts` | Add `'correction'` to enum + `parentJobId` column |
| `server/src/db/migrations/0001_correction_support.sql` | New migration SQL |
| `server/src/functions/profiles/analyseMoodboard.ts` | New handler |
| `server/src/functions/jobs/correct.ts` | New handler |
| `server/src/services/gemini/imageGenerator.ts` | Add `editImageWithGemini()` |
| `server/serverless.yml` | Register `analyseMoodboard` + `correctJob` |
| `server/src/functions/profiles/generate.ts` | Profile seed priority + prompt fragment injection |
| `client/src/components/project-builder/sections/StyleProfileSection.tsx` | New component |
| `client/src/components/project-builder/ProjectBuilderPage.tsx` | Insert StyleProfileSection |
| `client/src/components/project-builder/output/CorrectionPanel.tsx` | New component |
| `client/src/components/project-builder/output/RenderOutput.tsx` | Add correction button + CorrectionPanel mount |
