# AI Features Workbook — ai-draw.io
> **For Claude Code:** This is your working document. Read it top to bottom before doing anything.
> Work through each phase in order. After completing a task, change `[ ]` to `[x]` and update
> the status line from `STATUS: pending` to `STATUS: done` (or `STATUS: blocked — <reason>`).
> Never skip a phase. Never start a phase until all boxes in the previous phase are checked.

---

## How to use this file

1. Open Claude Code in VS Code at the project root (`e:\Projects\ai-draw.io\`)
2. Tell Claude Code: **"Read AI_FEATURES_WORKBOOK.md and work through it from the top"**
3. Claude Code will read this file, action each task, check boxes as it goes, and stop at
   any `STATUS: blocked` to report the issue before continuing
4. If you resume a session later, tell Claude Code: **"Read AI_FEATURES_WORKBOOK.md and
   continue from the first unchecked task"**

---

## Project context (read before starting)

```
Monorepo root:       e:\Projects\ai-draw.io\
Frontend:            client/  — React 19 + Vite + Tailwind CSS
Backend:             server/  — Node.js 22, Serverless Framework, AWS Lambda
Database:            Neon Postgres via Drizzle ORM
AI orchestration:    Google Gemini 2.5 Flash  → server/src/services/promptOrchestrator/
Image generation:    Google Imagen 4 (imagen-4-fast) via Gemini imageGenerator
Storage:             AWS S3 (LocalStack locally)

Key file locations
  Render pipeline entry:    server/src/services/promptOrchestrator/index.ts
  Pipeline stages:          server/src/services/promptOrchestrator/pipeline/
  Gemini master prompt:     server/src/services/gemini/masterPrompt.ts
  API handlers:             server/src/handlers/profiles/   and   server/src/handlers/jobs/
  Core server types:        server/src/types/
  DB schema:                server/src/db/schema.ts
  Project builder UI:       client/src/components/project-builder/
  Form sections:            client/src/components/project-builder/sections/
  Output panel:             client/src/components/project-builder/output/RenderOutput.tsx
  State hook:               client/src/components/project-builder/hooks/useProjectBuilder.ts
  API client:               client/src/services/profileService.ts
  Serverless config:        serverless.yml  (register new Lambda functions here)

Dev commands
  npm run dev:all                          — Vite :5173 + serverless-offline :3000
  npm run docker:up                        — LocalStack S3 + MailHog
  npm run db:migrate --workspace=server    — run Drizzle migrations

Architecture rules (always follow these)
  - New Lambda handlers go in server/src/handlers/ — follow the existing pattern in generate.ts
  - Every new handler must be registered in serverless.yml functions section
  - Client API calls go through authedRequest() in profileService.ts
  - State changes go through the useProjectBuilder reducer — add action types there
  - Types are duplicated client/server (no shared package) — always update both sides
  - canGenerate gate in ProjectBuilderPage.tsx controls the generate button
  - Seed lives on generation_jobs.seed — read from job record, never regenerate mid-flow
  - fields column in render_templates is JSONB — new optional keys need no DB migration
```

---

## Features being added

### Feature A — Style Profile System
A project-level style profile created from mood board images. The user uploads
reference images, Gemini Vision analyses them, and a structured profile is saved
to the render template. The profile's seed and prompt fragment are injected into
every render automatically — giving consistent style output across all wireframe
renders in the same project.

### Feature B — Element Correction (Inpainting)
After a render is produced, the user can paint a brush mask over a specific element
(e.g. the wrong chair), optionally upload a reference image of what it should be,
type an instruction, and submit. The server feathers the mask, composes a correction
prompt using the project profile, and calls Imagen's editImage API to replace only
the masked area while leaving the rest of the render intact.

---

## New files this workbook will create

### Server — new files
| File | Purpose |
|---|---|
| `server/src/handlers/profiles/analyseMoodboard.ts` | Mood board → StyleProfile via Gemini Vision |
| `server/src/handlers/jobs/correct.ts` | Inpaint correction handler |

### Client — new files
| File | Purpose |
|---|---|
| `client/src/components/project-builder/sections/StyleProfileSection.tsx` | Mood board upload + profile review UI |
| `client/src/components/project-builder/output/CorrectionPanel.tsx` | Canvas mask + correction submit UI |

### Modified files
| File | What changes |
|---|---|
| `server/src/types/` *(fields type file)* | Add `StyleProfile` type + `styleProfile?` to `RenderTemplateFields` |
| `server/src/db/schema.ts` | Add `parent_job_id` column + `'correction'` to status enum on `generation_jobs` |
| `server/src/services/promptOrchestrator/index.ts` | Inject profile seed + prompt fragment before Imagen call |
| `server/src/handlers/profiles/generate.ts` | Profile seed takes priority over user-supplied seed |
| `server/src/services/gemini/` *(image service)* | Add `editImageWithGemini()` wrapper if not present |
| `serverless.yml` | Register `analyseMoodboard` and `correctJob` Lambda functions |
| `client/src/components/project-builder/layout/FormPanel.tsx` | Add `StyleProfileSection` between Layout and Style sections |
| `client/src/components/project-builder/output/RenderOutput.tsx` | Add "Correct element" button + mount `CorrectionPanel` |
| `client/src/services/profileService.ts` | Add `analyseMoodboard()` and `correctJob()` API call functions |

---

---

# PHASE 0 — Setup

> One-time setup. Do this before any other phase.
> STATUS: done

- [x] **0.1 — Initialise CLAUDE.md**
  Run `/init` at the project root to generate a base CLAUDE.md, then replace its
  contents entirely with the block below. This gives every future session persistent
  context so you never need to re-explain the stack.

  ```markdown
  # ai-draw.io

  ## Stack
  - Monorepo: npm workspaces (client/ + server/)
  - Frontend: React 19 + Vite + Tailwind CSS — client/src/
  - Backend: Node.js 22 + Serverless Framework + AWS Lambda — server/src/
  - Database: Neon Postgres via Drizzle ORM
  - AI: Google Gemini 2.5 Flash (orchestration) + Imagen 4 (image generation)
  - Storage: AWS S3 (LocalStack locally)

  ## Key paths
  - Render pipeline entry: server/src/services/promptOrchestrator/index.ts
  - Pipeline stages: server/src/services/promptOrchestrator/pipeline/
  - Gemini master prompt: server/src/services/gemini/masterPrompt.ts
  - API handlers: server/src/handlers/profiles/ and server/src/handlers/jobs/
  - Core types: server/src/types/
  - DB schema: server/src/db/schema.ts
  - Project builder UI: client/src/components/project-builder/
  - Form sections: client/src/components/project-builder/sections/
  - Output panel: client/src/components/project-builder/output/RenderOutput.tsx
  - State hook: client/src/components/project-builder/hooks/useProjectBuilder.ts
  - API client: client/src/services/profileService.ts
  - Serverless config: serverless.yml

  ## Dev commands
  - npm run dev:all — Vite :5173 + serverless-offline :3000
  - npm run docker:up — LocalStack S3 + MailHog
  - npm run db:migrate --workspace=server — Drizzle migrations

  ## Architecture rules
  - New handlers go in server/src/handlers/ — follow generate.ts pattern
  - Every new handler must be registered in serverless.yml
  - Client API calls use authedRequest() in profileService.ts
  - State changes go through useProjectBuilder reducer
  - Types are duplicated client/server — always update both sides
  - fields JSONB in render_templates can add optional keys without migration
  - Seed lives on generation_jobs.seed — read from record, never regenerate

  ## Active feature work
  See AI_FEATURES_WORKBOOK.md at the project root for full context and task list.
  ```

- [x] **0.2 — Create docs/plans/ directory**
  Create the directory `docs/plans/` at the project root if it does not exist.
  This is where research and plan documents will be written during Phases 1 and 2.

---

# PHASE 1 — Research

> Read existing code and write findings. Do not change any source files in this phase.
> STATUS: done

- [x] **1.1 — Trace the prompt assembly point**
  Read `server/src/handlers/profiles/generate.ts` and follow the call through
  `orchestratePrompt()` in `server/src/services/promptOrchestrator/index.ts`.
  Find the exact line where `finalPrompt` is produced and where it is passed to
  `generateImageWithGemini()`. Identify the exact insertion point where a prefix
  string could be prepended.
  Write findings to `docs/plans/research-phase1.md` under heading "1. Prompt assembly point".

- [x] **1.2 — Confirm JSONB fields extensibility**
  Read the `RenderTemplateFields` type definition in `server/src/types/`.
  Confirm whether adding a new optional top-level key `styleProfile` to that
  interface requires a DB migration or is purely a TypeScript change.
  Write findings to `docs/plans/research-phase1.md` under heading "2. JSONB fields pattern".

- [x] **1.3 — Document the presigned-URL upload flow**
  Read `client/src/components/project-builder/sections/LayoutUploadSection.tsx`
  and `client/src/components/project-builder/hooks/useFileUpload.ts`.
  Document the exact sequence: how a file is selected, how the presigned URL is
  requested, how the S3 PUT is executed, and how the resulting URL is stored.
  Write findings to `docs/plans/research-phase1.md` under heading "3. Upload flow".

- [x] **1.4 — Document the render output panel structure**
  Read `client/src/components/project-builder/output/RenderOutput.tsx` and
  `client/src/components/project-builder/layout/OutputPanel.tsx`.
  Document the props each accepts and identify where a "Correct element" button
  can be added without disrupting the existing render/regenerate flow.
  Write findings to `docs/plans/research-phase1.md` under heading "4. Output panel".

- [x] **1.5 — Check for existing editImage wrapper**
  Read all files in `server/src/services/gemini/`.
  Check whether an `editImageWithGemini()` function already exists.
  Note the file name and function signature if found, or note it is absent.
  Write findings to `docs/plans/research-phase1.md` under heading "5. Gemini editImage".

---

# PHASE 2 — Implementation plan

> Write the plan document. Do not change any source files in this phase.
> STATUS: done

- [x] **2.1 — Write Feature A plan (Style Profile System)**
  Read `docs/plans/research-phase1.md`.
  Write a concrete plan for Feature A to `docs/plans/implementation-plan.md`
  under heading "Feature A — Style Profile System". Cover:
  - Exact file paths for every new and modified file
  - Props and type interfaces for every new component
  - The Gemini Vision prompt string to use for mood board analysis
  - The exact injection point and code pattern for seed + prompt fragment
  - Which existing patterns each piece follows

- [x] **2.2 — Write Feature B plan (Element Correction)**
  Continuing in `docs/plans/implementation-plan.md` under heading
  "Feature B — Element Correction". Cover:
  - Exact file paths for every new and modified file
  - Canvas implementation approach for the brush mask
  - Mask feathering approach (sharp library, blur radius 12px)
  - The Gemini Vision prompt for reference image style extraction
  - Correction prompt composition logic
  - The Imagen editImage API call parameters
  - DB changes: `parent_job_id` column and `'correction'` status value
  - serverless.yml entries for both new functions
  - Confirmation that correction jobs bypass the 2/day render limit

---

# PHASE 3 — Types and database

> Add shared types and run the DB migration before touching any handler or component.
> STATUS: done

- [x] **3.1 — Add StyleProfile type to server**
  Read the existing types in `server/src/types/` to find where
  `RenderTemplateFields` is defined.
  Add the following interface in the appropriate file:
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
  Add `styleProfile?: StyleProfile` as an optional field on `RenderTemplateFields`.

- [x] **3.2 — Mirror StyleProfile type on client**
  Find the equivalent types file in `client/src/` where `RenderTemplateFields`
  is defined (types are duplicated — not shared).
  Add the identical `StyleProfile` interface and `styleProfile?` field there.

- [x] **3.3 — Verify TypeScript compiles cleanly**
  Run a type-check on both workspaces to confirm no compile errors from the
  type additions before proceeding:
  ```
  npx tsc --noEmit  (run in both client/ and server/)
  ```

- [x] **3.4 — Add DB migration for correction feature**
  Read `server/src/db/schema.ts` to find the `generation_jobs` table definition.
  Read an existing migration file to confirm the migration file format.
  Create a new Drizzle migration that:
    1. Adds `parent_job_id` — UUID nullable, self-referencing FK to
       `generation_jobs.id`, SET NULL on delete
    2. Adds `'correction'` to the `generation_jobs` status enum
  Run the migration:
  ```
  npm run db:migrate --workspace=server
  ```
  Confirm it completes without errors.

---

# PHASE 4 — Server: mood board analysis endpoint

> Build the analyse-moodboard Lambda handler.
> STATUS: done

- [x] **4.1 — Build analyseMoodboard handler**
  Read `server/src/handlers/profiles/generate.ts` for the Lambda pattern
  (auth check, load template, error handling, response shape).
  Read `server/src/services/promptOrchestrator/pipeline/layoutAnalyzer.ts`
  for the Gemini multimodal image call pattern.

  Create `server/src/handlers/profiles/analyseMoodboard.ts`:

  ```
  Route:   POST /profiles/{id}/analyse-moodboard
  Auth:    JWT required — verify user owns the profile
  Body:    { imageUrls: string[] }  — 3 to 10 S3 URLs

  Steps:
    1. Auth check (JWT)
    2. Load render_template by id, verify user_id matches
    3. Validate imageUrls: must be array, length 3–10, all strings
    4. Call Gemini 2.5 Flash with all images in one multimodal request
       System instruction:
         "You are an interior design style analyser. Analyse these mood board
          images and return ONLY a valid JSON object with no preamble, no markdown
          fences, no explanation. Return exactly this shape:
          {
            furniture_style: string (max 20 words — forms, era, weight, silhouette),
            material_palette: string (max 20 words — surfaces, finishes, textures),
            colour_range: string (max 15 words — dominant tones and accents),
            spatial_density: one of exactly: sparse | moderate | layered
          }"
    5. Parse the JSON response — strip any accidental ``` fences before parsing
    6. Generate seed: Math.floor(Math.random() * 99999)
    7. Compose raw_prompt_fragment:
       "[furniture_style]. [material_palette]. [colour_range].
        [spatial_density] spatial arrangement."
    8. Return the full StyleProfile object:
       { furniture_style, material_palette, colour_range,
         spatial_density, seed, raw_prompt_fragment }

  Do not save to the database in this handler — saving happens when the
  client calls PUT /profiles/{id} with the updated fields including styleProfile.
  ```

- [x] **4.2 — Register analyseMoodboard in serverless.yml**
  Add the following entry to the `functions:` section of `serverless.yml`:
  ```yaml
  analyseMoodboard:
    handler: src/handlers/profiles/analyseMoodboard.handler
    timeout: 40
    events:
      - http:
          path: /profiles/{id}/analyse-moodboard
          method: post
          cors: true
  ```

- [x] **4.3 — Add analyseMoodboard to profileService.ts**
  Add the following function to `client/src/services/profileService.ts`
  following the existing `authedRequest` pattern:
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

---

# PHASE 5 — Server: profile injection into render pipeline

> Wire the style profile seed and prompt fragment into every render.
> Do not touch masterPrompt.ts or promptSynthesizer.ts — inject at the orchestrator return point only.
> STATUS: done

- [x] **5.1 — Inject profile seed into generate.ts**
  Read `server/src/handlers/profiles/generate.ts` in full.
  Find where the seed value is resolved before being passed to `orchestratePrompt()`
  or `generateImageWithGemini()`.
  Add the following logic — profile seed always wins over user-supplied seed:
  ```typescript
  const profileSeed = template.fields?.styleProfile?.seed;
  const resolvedSeed = profileSeed ?? body.seed ?? fields.seed ?? null;
  ```
  Use `resolvedSeed` everywhere the seed was previously used in this handler.

- [x] **5.2 — Inject prompt fragment in orchestrator**
  Read `server/src/services/promptOrchestrator/index.ts` in full.
  Find where `orchestratePrompt()` produces `finalPrompt` (the string passed
  to `generateImageWithGemini()`).
  Add the prefix injection after the orchestration result is received:
  ```typescript
  const profileFragment = fields?.styleProfile?.raw_prompt_fragment;
  const imagePrompt = profileFragment
    ? `${profileFragment} ${result.finalPrompt}`
    : result.finalPrompt;
  ```
  Pass `imagePrompt` to `generateImageWithGemini()` instead of `result.finalPrompt`.
  The fallback (no styleProfile) must behave identically to today.

- [x] **5.3 — Verify pipeline still compiles and passes type-check**
  Run `npx tsc --noEmit` in `server/` and confirm no errors.

---

# PHASE 6 — Client: StyleProfileSection component

> Build the mood board upload and profile review UI section.
> STATUS: done

- [x] **6.1 — Build StyleProfileSection.tsx**
  Read `client/src/components/project-builder/sections/LayoutUploadSection.tsx`
  for the upload pattern to reuse.
  Read `client/src/components/project-builder/sections/StyleSelectorSection.tsx`
  for the dark UI aesthetic to match.
  Read `client/src/components/project-builder/shared/SectionWrapper.tsx`
  for the section wrapper pattern.
  Read `client/src/components/project-builder/hooks/useProjectBuilder.ts`
  for the SET_FIELD reducer action pattern.

  Create `client/src/components/project-builder/sections/StyleProfileSection.tsx`:

  ```
  Props:
    profileId: string
    existingStyleProfile?: StyleProfile
    onProfileSaved: (profile: StyleProfile) => void

  Local state:
    uploadedUrls: string[]         — S3 URLs of uploaded mood board images
    isUploading: boolean
    isAnalysing: boolean
    analysisError: string | null
    draftProfile: StyleProfile | null   — result from API, editable before save
    isSaving: boolean

  Section structure:
    Header row:
      Label: "Style profile"
      Badge (shown only when existingStyleProfile is set):
        "Profile active" — green background, green text

    Image upload grid:
      Accept: image/* only, multiple selection, max 10 files
      Upload flow: reuse useFileUpload.ts presigned-URL pattern
        — upload fires on file selection, not on a button
      Show thumbnails in a 3-column grid with remove (×) buttons
      Show upload progress inline per image
      Minimum 3 images required before "Analyse" button enables

    Analyse button:
      Label: "Analyse mood board"
      Disabled: uploadedUrls.length < 3 or isAnalysing
      On click: call analyseMoodboard(profileId, uploadedUrls)
        Set isAnalysing = true during call
        On success: set draftProfile = result, isAnalysing = false
        On error: set analysisError = message, isAnalysing = false

    Profile result card (shown when draftProfile is not null):
      Four editable fields:
        furniture_style   — text input, label "Furniture style"
        material_palette  — text input, label "Material palette"
        colour_range      — text input, label "Colour range"
        spatial_density   — dropdown: sparse | moderate | layered, label "Spatial density"
      Read-only preview:
        Label: "Prompt fragment (auto-generated)"
        Value: recompute raw_prompt_fragment reactively from the four fields as user edits:
          "[furniture_style]. [material_palette]. [colour_range]. [spatial_density] spatial arrangement."
      Save button:
        Label: "Save profile to project"
        On click: call PUT /profiles/{profileId} with full fields including styleProfile
          Use authedRequest via profileService
          On success: call onProfileSaved(savedProfile)
          On error: show inline error

    If existingStyleProfile is set on mount:
      Show the result card pre-populated with existing values
      Allow re-analyse (upload new images and run again)

  Match Tailwind dark classes used in StyleSelectorSection.tsx and LightingPresetSection.tsx
  ```

- [x] **6.2 — Add StyleProfileSection to FormPanel.tsx**
  Read `client/src/components/project-builder/layout/FormPanel.tsx`.
  Import `StyleProfileSection` and insert it between `LayoutUploadSection`
  and `StyleSelectorSection`. Pass the required props from the builder state.

- [x] **6.3 — Add styleProfile action to useProjectBuilder reducer**
  Read `client/src/components/project-builder/hooks/useProjectBuilder.ts`.
  Add a `SET_STYLE_PROFILE` action type that updates `fields.styleProfile`
  in the reducer state. Wire `onProfileSaved` in `StyleProfileSection` to
  dispatch this action.

---

# PHASE 7 — Client: CorrectionPanel component

> Build the canvas brush mask and correction submission UI.
> STATUS: done

- [x] **7.1 — Build CorrectionPanel.tsx**
  Read `client/src/components/project-builder/output/RenderOutput.tsx` in full.
  Read `client/src/services/profileService.ts` for the authedRequest pattern.

  Create `client/src/components/project-builder/output/CorrectionPanel.tsx`:

  ```
  Props:
    jobId: string
    imageUrl: string
    profileId: string
    onCorrectionComplete: (newJob: GenerationJob) => void
    onClose: () => void

  Canvas behaviour:
    Render imageUrl as a background <img> element
    Overlay a <canvas> at 100% width/height of the image container
    Initialise canvas context on mount, resize on window resize

    Brush tool:
      On mousedown + mousemove: draw filled circles at cursor position
      Fill: rgba(255, 90, 30, 0.45)   — semi-transparent orange-red
      Radius: brushSize / 2
      globalCompositeOperation: 'source-over'

    Erase tool:
      Same as brush but globalCompositeOperation: 'destination-out'

    Track hasMask: boolean — true once any paint exists on canvas

    Export mask:
      canvas.toDataURL('image/png') — server handles feathering

  Controls below canvas:
    Tool toggle: "Brush" | "Erase" — styled toggle buttons, Brush active by default
    Brush size slider: min 10, max 60, default 28, label shows current px value
    Inpaint strength slider:
      min 40, max 95, default 72, step 1
      Left label: "Less change"   Right label: "More change"
      Show current value as percentage
    Reference image upload (optional):
      Single image file input, image/* only
      On selection: read as base64, store in local state
      Show filename + "Remove" option once selected
    Instruction input:
      Type: text
      Placeholder: "Describe what should replace the painted area"
      Required — validate not empty on submit
    Action row:
      "Cancel" button — calls onClose()
      "Apply correction" button — primary action

  Apply correction flow:
    1. Validate: hasMask must be true, instruction must not be empty
       Show inline error if either fails — do not submit
    2. Export canvas as base64 PNG (mask_image)
    3. If reference image selected, its base64 is already in local state (reference_image)
    4. Call correctJob(jobId, { mask_image, instruction, reference_image?, strength })
    5. Show loading state on button, disable all controls
    6. On success: call onCorrectionComplete(newJob)
    7. On error: show error message inline, re-enable controls

  Match Tailwind dark classes used in RenderOutput.tsx
  ```

- [x] **7.2 — Add correctJob to profileService.ts**
  Add the following function to `client/src/services/profileService.ts`:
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

- [x] **7.3 — Add "Correct element" button to RenderOutput.tsx**
  Read `client/src/components/project-builder/output/RenderOutput.tsx`.
  Add a `correctionOpen` boolean to local state, default false.
  Add a "Correct element" button — only visible when a completed job image exists.
  When clicked: set `correctionOpen = true`.
  Render `<CorrectionPanel>` below the image when `correctionOpen` is true.
  When `onCorrectionComplete` fires: update the displayed image to the new job's
  `imageUrl` and set `correctionOpen = false`.
  When `onClose` fires: set `correctionOpen = false`.

---

# PHASE 8 — Server: correction handler

> Build the inpaint correction Lambda handler.
> STATUS: done

- [x] **8.1 — Check for editImageWithGemini wrapper**
  Read the findings from task 1.5 in `docs/plans/research-phase1.md`.
  If `editImageWithGemini()` does not exist in `server/src/services/gemini/`,
  add it to the same file as `generateImageWithGemini()` following the same
  structure. It must accept:
  ```typescript
  editImageWithGemini(
    baseImageUrl: string,
    maskBase64: string,
    prompt: string,
    options: {
      seed?: number;
      strength?: number;   // maps to edit strength in Imagen API
      editMode?: string;   // default: 'inpaint_insertion'
    }
  ): Promise<{ imageBase64: string; mimeType: string }>
  ```
  Check the `@google/generative-ai` SDK or `@google-cloud/aiplatform` SDK
  (whichever is in `server/package.json`) for the correct editImage method.

- [x] **8.2 — Build correct.ts handler**
  Read `server/src/handlers/profiles/generate.ts` for the full Lambda pattern.
  Read `server/src/handlers/jobs/get.ts` for job fetch + ownership verification.
  Read `server/src/services/promptOrchestrator/pipeline/layoutAnalyzer.ts`
  for the Gemini Vision call pattern.

  Create `server/src/handlers/jobs/correct.ts`:

  ```
  Route:   POST /jobs/{id}/correct
  Auth:    JWT required — verify user owns the job
  Body:    {
             mask_image: string        — base64 PNG from canvas
             instruction: string       — what to replace the masked area with
             reference_image?: string  — base64 image, optional
             strength: number          — 0.40 to 0.95
           }

  Steps:
    1. Auth check (JWT)
    2. Load generation_job by id, verify user_id matches
    3. Verify job.status === 'completed'
       Return 422 if status is not completed
    4. Load render_template via job.profile_id
       Extract: fields.styleProfile?.raw_prompt_fragment  (may be undefined)
       Extract: fields.styleProfile?.seed                 (may be undefined)
       Fallback seed: job.seed
    5. Clamp strength to range 0.40–0.95
    6. Feather the mask:
       - Decode base64 mask string to a Buffer
       - Use sharp: sharp(buffer).blur(12).toBuffer()
         (add sharp to server/package.json if not already present)
       - Re-encode result to base64 string
    7. If reference_image provided:
       - Call Gemini 2.5 Flash Vision with the reference image
       - User prompt: "Describe the furniture or object style in this image
         in 20 words or less. Return only the description, no preamble."
       - Append to instruction: instruction + ". Style reference: " + descriptor
    8. Compose correction prompt:
       If raw_prompt_fragment exists:
         correctionPrompt = raw_prompt_fragment + " " + instruction
       Else:
         correctionPrompt = instruction
    9. Call editImageWithGemini(
         job.image_url,
         featheredMaskBase64,
         correctionPrompt,
         {
           seed: fields.styleProfile?.seed ?? job.seed,
           strength: strength,
           editMode: 'inpaint_insertion'
         }
       )
   10. Save corrected image to S3 generated bucket
       Follow same pattern as generate.ts for S3 upload and public URL resolution
   11. Insert new generation_job row:
       {
         user_id:          job.user_id,
         profile_id:       job.profile_id,
         status:           'correction',
         parent_job_id:    job.id,
         compiled_prompt:  correctionPrompt,
         image_url:        newImageUrl,
         image_key:        newImageKey,
         seed:             seed used in step 9,
         fields_snapshot:  job.fields_snapshot
       }
   12. Return the new generation_job object

  IMPORTANT: Do not apply the daily render limit check (2/day) in this handler.
  Corrections are edits, not new renders, and must not count against the daily cap.
  ```

- [x] **8.3 — Register correctJob in serverless.yml**
  Add the following entry to the `functions:` section of `serverless.yml`:
  ```yaml
  correctJob:
    handler: src/handlers/jobs/correct.handler
    timeout: 60
    events:
      - http:
          path: /jobs/{id}/correct
          method: post
          cors: true
  ```

- [x] **8.4 — Verify server compiles cleanly**
  Run `npx tsc --noEmit` in `server/` and confirm no errors before continuing.

---

# PHASE 9 — Integration validation

> Run both features end to end on the local stack. Do not mark any box done until
> the behaviour is confirmed working in the browser and server logs.
> STATUS: pending

- [ ] **9.1 — Start local stack**
  Run:
  ```
  npm run docker:up
  npm run dev:all
  ```
  Confirm frontend is running at http://localhost:5173
  Confirm API is running at http://localhost:3000

- [ ] **9.2 — Test style profile creation**
  - Create a new render template via the UI
  - Navigate to the StyleProfileSection in the form
  - Upload 3 image files
  - Confirm each image uploads via presigned URL (check LocalStack S3 at :4566)
  - Click "Analyse mood board"
  - Confirm the Gemini call returns a StyleProfile JSON (check server logs)
  - Edit the `furniture_style` field and confirm `raw_prompt_fragment` updates reactively
  - Click "Save profile to project"
  - Reload the page — confirm styleProfile is persisted in the template

- [ ] **9.3 — Test profile injection on render**
  - Trigger a render on the template saved in task 9.2
  - In server logs, confirm:
    - `styleProfile.seed` is used as the render seed (not a random new seed)
    - `raw_prompt_fragment` appears prepended to the compiled Imagen prompt
  - Trigger a second render of the same template
  - Confirm both renders logged the same seed and the same prompt fragment

- [ ] **9.4 — Test element correction**
  - On a completed render from task 9.3, click "Correct element"
  - Confirm the CorrectionPanel opens with the render image as background
  - Paint a brush mask over an area of the image
  - Type an instruction: "Replace with a dark leather lounge chair"
  - Set strength to 72%
  - Click "Apply correction"
  - In server logs, confirm:
    - The mask PNG was received
    - The mask was feathered with sharp blur(12)
    - `editImageWithGemini` was called with the correct prompt and seed
    - A new generation_job with status 'correction' and parent_job_id set was inserted
  - Confirm the corrected image appears in the output panel
  - Confirm the seed used in the correction matches the template's styleProfile.seed

- [ ] **9.5 — Test optional reference image in correction**
  - Repeat task 9.4 but also upload a reference image before submitting
  - Confirm in server logs that Gemini Vision was called on the reference image
  - Confirm the style descriptor was appended to the instruction in the correction prompt

- [ ] **9.6 — Write validation report**
  Write a summary of all test results to `docs/plans/validation-report.md`.
  For any failures, record the exact file name and line number.
  Mark any failed tasks as `STATUS: blocked — <description>` in this workbook.

---

# Progress summary

> Claude Code: update this table after completing each phase.

| Phase | Description | Status |
|---|---|---|
| 0 | Setup — CLAUDE.md + docs directory | done |
| 1 | Research — read existing code, write findings | done |
| 2 | Plan — write implementation plan document | done |
| 3 | Types + DB migration | done |
| 4 | Server: analyseMoodboard handler | done |
| 5 | Server: profile injection into render pipeline | done |
| 6 | Client: StyleProfileSection component | done |
| 7 | Client: CorrectionPanel component | done |
| 8 | Server: correction handler | done |
| 9 | Integration validation | pending — requires local stack running |

---

## Troubleshooting notes

**If Claude Code drifts into unrelated files (e.g. legacy diagrams handlers):**
Type: `# Stay focused — only read files listed in the current task`

**If a phase produces a large diff:**
Run `/checkpoint` before moving to the next phase so you can `/rewind` if needed.

**If the Imagen editImage API method is unclear:**
Check `server/package.json` for whether `@google/generative-ai` or
`@google-cloud/aiplatform` is the SDK in use, then ask Claude Code to read the
SDK's TypeScript types for the editImage method signature before writing the wrapper.

**If the daily render limit interferes with correction testing:**
The correction handler must not call the daily limit check. If you see 429 errors
on correction requests, add `if (isCorrectionJob) return` before the limit logic
in the shared check, or skip it entirely in `correct.ts` (it is a separate handler).

**If sharp is not in server/package.json:**
Run: `npm install sharp --workspace=server`
sharp is a native Node module — confirm it builds correctly in Lambda by checking
the Serverless bundler config in `serverless.yml` for any `externals` or `nativeDependencies` config.
