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
