# Phase 1 Research Findings

> Read-only research. No source files were modified.

---

## PATH DISCREPANCY — Important

The workbook refers to `server/src/handlers/` but the actual directory is `server/src/functions/`.
All handler/function paths in this project use `server/src/functions/`.
New files should be created at:
- `server/src/functions/profiles/analyseMoodboard.ts`  (not handlers/)
- `server/src/functions/jobs/correct.ts`               (not handlers/)

The workbook also references `FormPanel.tsx` as where sections are rendered, but sections
are actually assembled in `ProjectBuilderPage.tsx` inside a `formContent` JSX block and
passed as `{children}` to `FormPanel`. New sections must be inserted in `ProjectBuilderPage.tsx`.

---

## 1. Prompt assembly point

**File:** `server/src/functions/profiles/generate.ts`

Seed is resolved at **lines 95–98**:
```typescript
const seed: number | null =
  'seed' in body ? (typeof body.seed === 'number' ? body.seed : null)
  : typeof fields.seed === 'number' ? fields.seed
  : null;
```

Orchestration runs at **lines 142–148**:
```typescript
orchestration = await orchestratePrompt({
  fields,
  wireframeUrl: template.wireframeUrl ?? undefined,
  sceneInput:   body.sceneInput,
  targetModel,
  options:      body.options,
});
```

`finalPrompt` is passed to Gemini image generation at **line 179**:
```typescript
const { imageUrl, imageKey, durationMs, conditioned } = await generateImageWithGemini(
  orchestration.finalPrompt,
  { ... }
);
```

**Injection point for profile fragment:** Between lines 153 and 178 in `generate.ts`,
after getting the orchestration result but before calling `generateImageWithGemini`.
The workbook describes this as injecting "in orchestrator index.ts" but since the
orchestrator returns a plain object and doesn't call generateImageWithGemini itself,
the actual injection must happen in `generate.ts`.

Inside `promptOrchestrator/index.ts`, `finalPrompt` is produced at **line 109**:
```typescript
const formattedPrompt = adapter.formatPrompt(synthesisedPrompt);
```
and returned at line 114 as `finalPrompt: formattedPrompt`.

**Exact insertion point for styleProfile fragment (in generate.ts):**
After the `orchestration = await orchestratePrompt(...)` block (around line 153),
before `generateImageWithGemini(orchestration.finalPrompt, ...)`:
```typescript
const profileFragment = fields?.styleProfile?.raw_prompt_fragment;
const imagePrompt = profileFragment
  ? `${profileFragment} ${orchestration.finalPrompt}`
  : orchestration.finalPrompt;
// Then pass imagePrompt instead of orchestration.finalPrompt to generateImageWithGemini
```

---

## 2. JSONB fields pattern

**File:** `server/src/types/profiles.ts`

`RenderTemplateFields` is a TypeScript interface. The `fields` column in `render_templates`
is JSONB in Postgres (confirmed from architecture notes and schema).

Adding `styleProfile?: StyleProfile` is a **pure TypeScript change** — no DB migration
is required. The JSONB column accepts any valid JSON, so new optional keys are stored
without schema changes. This is explicitly confirmed by the architecture rule:
> "fields JSONB in render_templates can add optional keys without migration"

---

## 3. Upload flow

**File:** `client/src/components/project-builder/hooks/useFileUpload.ts`

The upload sequence:
1. Retrieve JWT from `localStorage.getItem('authToken')`
2. `POST /uploads/presigned-url` with `{ fileType, folder: 'wireframes' }`
   - Returns `{ presignedUrl, publicUrl }`
3. `PUT presignedUrl` with the raw `File` object as body, `Content-Type` header set
4. Return `publicUrl` — this is the URL stored in state and persisted to the DB

For mood board images in `StyleProfileSection`, the same hook can be reused directly.
Multiple images require calling `useFileUpload()` once per image slot OR calling
`uploadFile()` sequentially for each selected file. For a grid of N images, the simplest
approach is to instantiate one `useFileUpload` instance and call `uploadFile()` in a loop.
The `folder` parameter should be `'moodboard'` to keep them separate from wireframes.

Note: `useFileUpload` is stateful (tracks `uploading` + `uploadError` for one upload at a
time). For multi-image upload with per-image progress, the component needs per-file local
state rather than relying on the hook's own state.

---

## 4. Output panel

**RenderOutput.tsx** (`client/src/components/project-builder/output/RenderOutput.tsx`):
- Props: `{ result: GenerateResult }`
- Renders: image block → metadata chips row (aiEnhanced, durationMs, seed) → warnings block
- No local state — purely presentational

**FormPanel.tsx** (`client/src/components/project-builder/layout/FormPanel.tsx`):
- Props: `{ children, onBack, saving, saveError, lastSaved, onSave }`
- Renders a sticky header + scrollable content area, passing `children` through
- Does NOT assemble sections directly

**Actual sections assembly:** `ProjectBuilderPage.tsx` lines 119–181
- Sections are assembled in a `formContent` JSX block
- Passed as `children` to `<FormPanel>`

**"Correct element" button insertion point:**
In `RenderOutput.tsx`, after the metadata chips `<div>` (after line 52),
add a button row visible only when `result.imageUrl` is truthy.
A `correctionOpen` boolean in local state (useState) controls `CorrectionPanel` visibility.
The button should be styled consistently with the existing dark UI chips.

---

## 5. Gemini editImage

**Files scanned:**
- `server/src/services/gemini/imageGenerator.ts`
- `server/src/services/gemini/client.ts`
- `server/src/services/gemini/index.ts`
- `server/src/services/gemini/masterPrompt.ts`
- `server/src/services/gemini/templates.ts`
- `server/src/services/gemini/retry.ts`

**Finding:** `editImageWithGemini()` does **NOT exist** in any of these files.

**SDK in use:** `@google/genai` — imported as `GoogleGenAI` in `imageGenerator.ts` line 1.
The generate call uses `client.models.generateContent()` with `responseModalities: ['IMAGE']`.

**Adding editImageWithGemini:** Should be added to `imageGenerator.ts` alongside
`generateImageWithGemini()`. The same `GoogleGenAI` client singleton and pattern apply.
For inpainting, Gemini's image edit API accepts a base image + mask + instruction prompt.
The correct SDK method to verify is `client.models.generateImages()` with edit parameters
or `generateContent()` with image + mask parts — needs verification against the
`@google/genai` SDK types in `server/node_modules/@google/genai`.
