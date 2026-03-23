# ai-draw.io — Project Overview

> **Purpose of this document:** Comprehensive reference for AI-assisted review, onboarding, and planning. Covers architecture, data model, AI pipeline, API surface, UI structure, and dev workflow.

---

## 1. What This Project Does

**ai-draw.io** is an interior rendering template system for architectural and retail interior design firms. Users describe a shop interior (type, materials, lighting, camera, style), upload a hand-drawn wireframe or floorplan, and the system generates a photorealistic AI render using Google Imagen 4.

**Typical workflow:**
1. Create a render template (shop type + material palette + lighting + design style)
2. Upload a wireframe sketch as layout reference
3. Click "Render" — the server runs a 6-stage AI orchestration pipeline
4. Imagen 4 produces a photorealistic interior render conditioned on the wireframe
5. Results are stored as generation jobs and displayed in a gallery

**Live URL:** `https://ai-draw.inthing.co.za`
**API URL:** `https://ai-draw-api.inthing.co.za`
**AWS Region:** `af-south-1` (Africa, Cape Town)

---

## 2. Monorepo Structure

```
e:\Projects\ai-draw.io\
├── client/                      # React 19 + Vite frontend (SPA)
├── server/                      # Node.js Serverless Framework backend (AWS Lambda)
├── scripts/                     # Bash + PowerShell deploy scripts
├── .github/workflows/deploy.yml # CI/CD pipeline
└── package.json                 # Root npm workspaces (client + server)
```

Root `package.json` uses npm workspaces. Key scripts:

| Command | Action |
|---|---|
| `npm run dev:all` | Start client (Vite) + server (serverless-offline) concurrently |
| `npm run docker:up` | Start LocalStack + MailHog via Docker Compose |
| `npm run deploy` | Deploy all (backend → frontend) |
| `npm run db:migrate --workspace=server` | Run Drizzle migrations |

---

## 3. Technology Stack

### Frontend (`client/`)
| Layer | Tech |
|---|---|
| Framework | React 19 + Vite |
| Styling | Tailwind CSS |
| State | `useReducer` in `useProjectBuilder` hook |
| Auth | JWT (localStorage) + Google OAuth |
| API client | `fetch`-based `authedRequest` in `profileService.ts` |
| Type-sharing | Types duplicated from server (not a shared package) |

### Backend (`server/`)
| Layer | Tech |
|---|---|
| Runtime | Node.js 22.x on AWS Lambda |
| Framework | Serverless Framework v4 |
| Database | Neon.tech serverless Postgres (via Drizzle ORM) |
| ORM | Drizzle ORM |
| Auth | JWT (jose) + Google OAuth token verification |
| Object Storage | AWS S3 (LocalStack locally) |
| Email | AWS SES / SMTP (MailHog locally) |
| AI - Orchestration | Google Gemini 2.5 Flash |
| AI - Image Generation | Google Imagen 4 (`imagen-4-fast`) via Gemini imageGenerator |
| Secrets | AWS Secrets Manager (local: env file) |

---

## 4. Environment Variables

Key vars (from `server/.env.example`):

```env
DATABASE_URL=postgresql://<user>:<password>@<host>.neon.tech/<dbname>?sslmode=require
JWT_SECRET=...
GOOGLE_CLIENT_ID=...          # OAuth
GOOGLE_AI_API_KEY=...         # Covers Gemini 2.5 Flash + Imagen 4
GEMINI_API_KEY=...            # Alternative key slot
S3_UPLOADS_BUCKET=ai-draw-io-uploads
S3_GENERATED_BUCKET=ai-draw-io-generated
S3_ENDPOINT=http://localhost:4566    # LocalStack (local only)
SMTP_HOST=localhost
SMTP_PORT=1025                # MailHog (local only)
```

Serverless-specific env values are stage-resolved from `serverless.yml` custom section — `local` vs `production`.

---

## 5. Database Schema (Drizzle / Postgres)

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `email` | text UNIQUE NOT NULL | |
| `name` | text | |
| `password` | text nullable | null for Google OAuth users |
| `google_id` | text nullable | |
| `avatar` | text nullable | |
| `role` | text | default `'user'` |
| `email_verified` | timestamp nullable | |
| `created_at` / `updated_at` | timestamp | |

### `diagrams`
Legacy draw.io diagram table (not part of the rendering flow).

| Column | Type |
|---|---|
| `id` | UUID PK |
| `user_id` | UUID FK → users |
| `name` | text |
| `data` | jsonb |
| `thumbnail` | text nullable |

### `render_templates` (was `prompt_profiles`)
The core template entity. One per rendering project.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users (CASCADE) | |
| `name` | text | Template title |
| `description` | text nullable | Used as `clientName` in UI |
| `fields` | jsonb | Full `RenderTemplateFields` object |
| `wireframe_url` | text nullable | S3 URL of uploaded wireframe sketch |
| `floorplan_url` | text nullable | S3 URL of uploaded floorplan |
| `depth_map_url` | text nullable | S3 URL of uploaded depth map |
| `created_at` / `updated_at` | timestamp | |

### `generation_jobs`
One row per render attempt. Referenced as the gallery source.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | |
| `profile_id` | UUID FK → render_templates (SET NULL) | |
| `status` | enum | `pending \| compiling \| generating \| completed \| failed` |
| `compiled_prompt` | text nullable | Final Imagen-ready prompt |
| `negative_prompt` | text nullable | |
| `image_url` | text nullable | Public S3 URL of generated image |
| `image_key` | text nullable | S3 object key |
| `fields_snapshot` | jsonb | Fields frozen at render time |
| `seed` | integer nullable | For reproducible renders |
| `render_plan_version` | text nullable | Pipeline schema version (e.g. `'1.0'`) |
| `material_mapping` | jsonb nullable | Resolved `RenderPlanMaterials` at render time |
| `error_message` | text nullable | |
| `duration_ms` | integer nullable | Total wall time |
| `created_at` / `updated_at` | timestamp | |

**Deprecated aliases** (kept in schema for build compat):
- `promptProfiles` → alias for `renderTemplates`
- `PromptProfile` → alias for `InteriorRenderTemplate`

---

## 6. Domain Model: `RenderTemplateFields`

The JSONB payload stored in `render_templates.fields` and snapshotted into `generation_jobs.fields_snapshot`.

### Required fields
| Field | Type | Description |
|---|---|---|
| `shopType` | `string` | e.g. "women's fashion boutique", "coffee shop" |
| `lightingPreset` | `LightingPreset` | See enum below |
| `designStyle` | `DesignStyle` | See enum below |

> Note: `cameraPreset` exists in the client-side type but is **not** in the server-side type. Camera angle is now inferred from the wireframe by Gemini layout analysis.

### Optional material fields (6 surfaces)
| Field | Values (examples) |
|---|---|
| `floorMaterial` | `polished_concrete`, `hardwood_oak`, `marble_white`, `terrazzo`, `ceramic_tile`, `vinyl_plank`, … (11 total) |
| `wallMaterial` | `painted_white`, `raw_concrete`, `exposed_brick`, `fluted_panel`, `glass_partition`, … (13 total) |
| `ceilingMaterial` | `painted_white`, `exposed_services`, `exposed_timber_beams`, `coffered`, `black_grid`, … (9 total) |
| `counterMaterial` | `marble_white`, `brushed_steel`, `glass_with_led`, `polished_concrete`, … (10 total) |
| `shelvingMaterial` | `natural_oak`, `powder_coated_steel`, `glass_shelving`, `reclaimed_wood`, … (9 total) |
| `featureWallMaterial` | `living_plant_wall`, `backlit_onyx`, `wood_slat_vertical`, `stone_mosaic`, … (10 total) |
| `decorativeMaterials` | free text (accent materials, props) |

### Lighting presets (`LightingPreset`)
| Value | Description |
|---|---|
| `warm_retail` | 3000–3500K warm amber ambient |
| `neutral_commercial` | 4000K even balanced commercial |
| `luxury_spotlight` | Dramatic accent, dark ambient |
| `natural_daylight` | Storefront glazing dominant, cool 5500K |
| `evening_ambient` | Warm low-light atmospheric |
| `gallery_white` | 4500K even white wash, museum-quality |

### Design styles (`DesignStyle`)
`minimalist` | `industrial` | `luxury_boutique` | `scandinavian` | `contemporary_retail` | `japandi` | `art_deco` | `biophilic` | `maximalist`

### Rendering controls (all optional)
| Field | Options |
|---|---|
| `photorealisticLevel` | `concept \| standard \| high \| ultra` |
| `textureSharpness` | `soft \| standard \| sharp \| ultra_sharp` |
| `depthOfField` | `none \| subtle \| moderate \| strong` |
| `reflectionIntensity` | `none \| subtle \| moderate \| strong` |
| `shadowSoftness` | `hard \| medium \| soft \| diffused` |
| `aspectRatio` | `16:9` (default) `\| 4:3 \| 1:1 \| 9:16` |
| `seed` | `number \| null` (for reproducible renders) |

### Misc optional
- `spaceDescription` — free text concept description
- `lightingNotes` — e.g. "add neon sign behind counter"
- `colorScheme` — e.g. "warm earth tones with brass accents"
- `architecturalReference` — e.g. "Aesop store aesthetic"
- `negativePrompt` — standard diffusion negative

---

## 7. AI Pipeline: 6-Stage Orchestration

Entry point: `server/src/services/promptOrchestrator/index.ts` → `orchestratePrompt()`

```
OrchestrationRequest
  { fields, wireframeUrl, sceneInput, targetModel, options }
       │
       ▼
Stage 1: validate          pipeline/validate.ts
  Required fields check → ValidationResult
       │
       ▼
Stage 2: resolve adapter   adapters/imagenAdapter.ts
  TargetModel → ModelAdapter
       │
       ▼
Stage 3: analyzeLayout     pipeline/layoutAnalyzer.ts
  wireframeUrl → Gemini multimodal call → SpatialAnalysis
  (skipped if no wireframe or skipLayoutAnalysis=true)
  Graceful fallback: getDefaultSpatialAnalysis()
       │
       ▼
Stage 4: assembleRenderPlan   pipeline/renderPlanAssembler.ts
  fields + SpatialAnalysis → RenderPlan (deterministic, no AI)
  - Resolves all material enums → PBRMaterialSpec (from materialResolver.ts)
  - Resolves lighting/camera/style enums → imagenPhrases (token dictionary)
  - Attaches spatialContext, seed, compiledAt timestamp
       │
       ▼
Stage 5: synthesizePrompt  pipeline/promptSynthesizer.ts
  RenderPlan → Gemini 2.5 Flash → final Imagen prose prompt
  Parses "FINAL_PROMPT:" section from master prompt output
  Deterministic fallback: assemblePrompt() from pipeline/assemble.ts
       │
       ▼
Stage 5b: assemblePrompt   pipeline/assemble.ts (legacy token assembler)
  Kept for debugging / A/B / fallback reference
       │
       ▼
Stage 6: format            adapters/imagenAdapter.ts
  adapter.formatPrompt()        → cleans markdown, applies char limits
  adapter.formatNegativePrompt() → formats negative prompt
       │
       ▼
OrchestrationResult
  { finalPrompt, negativePrompt, aspectRatio, assembledPrompt,
    aiEnhanced, renderPlan, warnings, model }
```

### Key types

**`PBRMaterialSpec`** — physically-based rendering descriptor:
```typescript
{
  name: string;
  roughness: 'smooth' | 'low' | 'medium' | 'high' | 'very_high';
  metalness: 'none' | 'low' | 'medium' | 'high';
  lightInteraction: string;   // narrative lighting behaviour
  imagenPhrase: string;       // verbatim token for Imagen prompt
}
```

**`SpatialAnalysis`** — output of wireframe analysis:
```typescript
{
  hasWireframe: boolean;
  zones: string[];              // e.g. ["entry zone", "display area", "counter"]
  impliedPerspective?: string;
  circulationPath?: string;
  structuralElements: string[];
  layoutNotes: string;          // free-text injected into RenderPlan
}
```

**`RenderPlan`** — structured intermediate representation (version `'1.0'`):
```typescript
{
  version: '1.0';
  spaceType: string;
  spaceDescription?: string;
  spatialContext: SpatialAnalysis;
  materials: RenderPlanMaterials;  // { floor?, walls?, ceiling?, counter?, shelving?, featureWall? }
  lighting: { preset, imagenDescription, colourTemperature?, notes? };
  camera: { preset, imagenDescription, aspectRatio };
  style: { designStyle, imagenDescription, colourScheme?, architecturalReference? };
  renderControls: { photorealisticLevel?, textureSharpness?, depthOfField?, reflectionIntensity?, shadowSoftness? };
  seed?: number | null;
  sceneOverrides?: SceneInput;
  compiledAt: string;
}
```

### Gemini System Prompt
Located at `server/src/services/gemini/masterPrompt.ts`. The "Lumen" persona instructs Gemini to:
- Read the full `RenderPlan` JSON
- Output a photorealistic Imagen-optimised prose prompt
- End output with `FINAL_PROMPT:` section (parsed by `promptSynthesizer.ts`)
- Use material `imagenPhrase` tokens verbatim (no improvisation)

---

## 8. Generation Flow (Full Request Lifecycle)

```
Client: POST /profiles/{id}/generate
  body: { targetModel?, sceneInput?, options?, seed?, previewData? }
         │
         ▼
generate.ts Lambda:
  1. Auth check (JWT)
  2. Load render_template by id + userId
  3. Validate wireframeUrl present (required)
  4. Validate required fields (shopType, lightingPreset, designStyle)
  5. Daily render limit check (DAILY_LIMIT = 2, resets at UTC midnight)
  6. Insert generation_job (status: 'pending')
  7a. If previewData supplied → reuse compiled prompt (skip orchestration)
  7b. Otherwise → update job to 'compiling', run orchestratePrompt()
  8. Update job to 'generating', store compiledPrompt
  9. Call generateImageWithGemini(finalPrompt, { wireframeUrl, aspectRatio, metadata })
     - Gemini 2.5 Flash image generation conditioned on wireframe
     - Image saved to S3 (generated bucket)
 10. Update job to 'completed', store imageUrl, imageKey, durationMs,
     renderPlanVersion, materialMapping, seed
 11. Return: { jobId, status, imageUrl, compiledPrompt, aiEnhanced,
              assembledPrompt, renderPlan, seed, warnings, durationMs }
```

**Two-step compile + generate** is supported:
- `POST /profiles/{id}/compile` — runs orchestration only, returns `CompileResult`
  (no image generated; client can preview the prompt)
- `POST /profiles/{id}/generate` with `previewData` — skips orchestration, generates image from pre-approved prompt

---

## 9. API Endpoints

All routes prefixed with no stage (noPrependStageInUrl: true). Base: `http://localhost:3000` (local) or `https://ai-draw-api.inthing.co.za` (prod).

### Auth
| Method | Path | Handler | Notes |
|---|---|---|---|
| POST | `/auth/register` | `register.ts` | Email+password |
| POST | `/auth/login` | `login.ts` | Returns JWT |
| POST | `/auth/google` | `googleAuth.ts` | Google ID token → JWT |
| GET | `/auth/me` | `getMe.ts` | Returns user from JWT |

### Uploads
| Method | Path | Handler | Notes |
|---|---|---|---|
| POST | `/uploads/presigned-url` | `getPresignedUrl.ts` | Returns S3 presigned PUT URL |

### Diagrams (legacy)
| Method | Path | Handler |
|---|---|---|
| GET | `/diagrams` | `diagrams/list.ts` |
| POST | `/diagrams` | `diagrams/create.ts` |
| GET | `/diagrams/{id}` | `diagrams/get.ts` |
| PUT | `/diagrams/{id}` | `diagrams/update.ts` |
| DELETE | `/diagrams/{id}` | `diagrams/delete.ts` |

### Render Templates (Profiles)
| Method | Path | Handler | Timeout |
|---|---|---|---|
| GET | `/profiles` | `profiles/list.ts` | default |
| POST | `/profiles` | `profiles/create.ts` | default |
| GET | `/profiles/{id}` | `profiles/get.ts` | default |
| PUT | `/profiles/{id}` | `profiles/update.ts` | default |
| DELETE | `/profiles/{id}` | `profiles/delete.ts` | default |
| POST | `/profiles/{id}/compile` | `profiles/compile.ts` | 40s |
| POST | `/profiles/{id}/generate` | `profiles/generate.ts` | 60s |
| POST | `/profiles/smart-generate` | `profiles/smartGenerate.ts` | 90s |

### Generation Jobs (Gallery)
| Method | Path | Handler |
|---|---|---|
| GET | `/jobs` | `jobs/list.ts` |
| GET | `/jobs/{id}` | `jobs/get.ts` |

---

## 10. S3 Buckets

| Bucket | Purpose | Access |
|---|---|---|
| `ai-draw-io-uploads` (local) / `ai-draw-io-uploads-production` | User wireframe/floorplan uploads | Public read, presigned PUT |
| `ai-draw-io-generated` (local) / `ai-draw-io-generated-production` | AI-generated render images | Public read |
| `ai-draw.inthing.co.za` (prod) | Frontend static site hosting | Public read, website config |

All buckets have CORS configured for `localhost:5173` and `https://ai-draw.inthing.co.za`.

---

## 11. Frontend Structure

### App Shell
- `client/src/App.tsx` — router, protected routes
- `client/src/auth/AuthContext.tsx` — JWT auth state
- `client/src/components/layout/AppShell.tsx` + `Sidebar.tsx`

### Project Builder UI (current, active)
All under `client/src/components/project-builder/`:

```
ProjectBuilderPage.tsx       — orchestrator component (useReducer state)
├── hooks/
│   ├── useProjectBuilder.ts — state reducer (LOAD_PROFILE, SET_FIELD, SET_DIRTY, etc.)
│   ├── useAutoSave.ts       — 1500ms debounce auto-save
│   └── useFileUpload.ts     — presigned URL upload flow
├── layout/
│   ├── BuilderLayout.tsx    — two-column layout (FormPanel + OutputPanel)
│   ├── FormPanel.tsx        — left: all form sections
│   └── OutputPanel.tsx      — right: render output + inspector
├── sections/
│   ├── ProjectOverviewSection.tsx  — template name + client name
│   ├── LayoutUploadSection.tsx     — wireframe/depth map upload
│   ├── StyleSelectorSection.tsx    — designStyle (9 options, card grid)
│   ├── LightingPresetSection.tsx   — lightingPreset (6 options, card grid)
│   ├── MaterialAssignmentSection.tsx — all 6 surface dropdowns
│   └── RenderControlsSection.tsx  — quality/seed controls
├── cards/
│   ├── LightingPresetCard.tsx
│   └── StyleCard.tsx
├── materials/
│   ├── SurfaceTile.tsx
│   ├── MaterialDropdown.tsx
│   └── materialData.ts          — display metadata for all material options
├── output/
│   ├── RenderOutput.tsx          — image display + generate button
│   ├── RenderPlanInspector.tsx   — collapsible debug view of RenderPlan JSON
│   └── OutputActions.tsx         — download / copy prompt actions
└── shared/
    ├── SectionWrapper.tsx
    ├── AdvancedDisclosure.tsx
    ├── FieldLabel.tsx
    └── SaveStatusIndicator.tsx
```

**canGenerate** requires: `wireframeUrl` + `shopType` + `lightingPreset` + `designStyle` + `profileId` all set.

### Legacy ProfileForm (not rendered, kept for reference)
`client/src/components/profiles/ProfileForm/` — accordion-based form, superseded by project-builder.

### Gallery
`client/src/components/gallery/GenerationStatus.tsx` + `ImageCard.tsx`

---

## 12. Auth Flow

1. **Email/Password:** `POST /auth/register` → bcrypt hashed password → user row → JWT
2. **Google OAuth:** Client gets Google ID token → `POST /auth/google` → server verifies with Google → upsert user → JWT
3. **JWT:** Stored in `localStorage` as `authToken`. Sent as `Authorization: Bearer <token>` header. 7-day expiry.
4. **Protected routes:** `ProtectedRoute.tsx` checks `AuthContext`.

---

## 13. Local Development

### Prerequisites
- Node.js 22+
- Docker (for LocalStack + MailHog)
- Google AI API key (Gemini + Imagen)
- Neon.tech Postgres connection string

### Setup
```bash
# Install all workspaces
npm install

# Start Docker services (LocalStack for S3, MailHog for email)
npm run docker:up

# Copy and fill env
cp server/.env.example server/.env
# Edit server/.env with DATABASE_URL, GOOGLE_AI_API_KEY, etc.

# Run migrations
npm run db:migrate --workspace=server

# Initialize LocalStack S3 buckets
bash scripts/init-localstack-s3.sh

# Start everything
npm run dev:all
```

Local endpoints:
- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`
- LocalStack S3: `http://localhost:4566`
- MailHog UI: `http://localhost:8025`

---

## 14. Deployment

Managed by Serverless Framework. Scripts in `scripts/`:

| Script | Action |
|---|---|
| `deploy-all.sh` | Deploy backend then frontend |
| `deploy-backend.sh` | `sls deploy --stage production` |
| `deploy-frontend.sh` | `vite build` + `aws s3 sync` to S3 website bucket |
| `update-secrets.sh` | Push env vars to AWS Secrets Manager |

CI/CD: `.github/workflows/deploy.yml` (GitHub Actions).

IAM: Custom `LambdaExecutionRole` with explicit regional service principal for `af-south-1` (required for opt-in AWS region).

---

## 15. Key Constraints & Notes

- **Daily render limit:** 2 renders per user per UTC day (enforced in `generate.ts`). Returns HTTP 429 on breach.
- **Wireframe required:** Generation fails with 422 if no `wireframeUrl` is set on the template.
- **Seed reproducibility:** Seed stored on `generation_jobs.seed` column (queryable). Passed through orchestration context. Does not guarantee pixel-identical output from Imagen (model-side limitation).
- **Camera preset deprecated server-side:** `cameraPreset` field exists in client types for UI display but is not in the server's `RenderTemplateFields`. Camera angle is derived from wireframe analysis.
- **JSONB evolution:** `fields` column is JSONB — schema can evolve without DB migrations.
- **Gemini fallback:** If Gemini is unavailable (quota/network), the orchestrator falls back to the deterministic `assemblePrompt()` result. `aiEnhanced: false` is returned to the client.
- **Pre-compile flow:** Client can call `/compile` first to preview the prompt, then pass `previewData` to `/generate` to skip orchestration on the server entirely (faster, avoids duplicate Gemini calls).
- **`ProfileBuilderPage.tsx`** (the old page) still references old mode/basicIntent UI — not refactored. The active UI is `ProjectBuilderPage.tsx`.
- **Deprecated aliases:** `ProfileFields`, `ProfileMode`, `PromptProfile`, `promptProfiles` kept in both client and server for build compatibility during migration.
