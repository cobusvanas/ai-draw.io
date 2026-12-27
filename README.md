# ai-draw.io

## About

A tool for architects and retail interior designers to turn a rough idea into a realistic picture of a shop interior. The designer describes the space (type of shop, materials, lighting, camera angle, style), uploads a hand-drawn sketch or floor plan for the layout, and AI produces a photorealistic render. The settings can be saved as templates and reused. Despite the name, it is not a diagram drawing tool.

**Where it stands:** a web app with a front end, a cloud back end and an AI rendering pipeline.

## Stack
- `client/` - React, Vite, Tailwind CSS
- `server/` - Node.js, Serverless Framework on AWS Lambda
- Neon Postgres with Drizzle ORM, Google Gemini and Imagen, AWS S3 (LocalStack locally)

## Run locally
```
npm install
npm run dev:all
```
More detail: `PROJECT_OVERVIEW.md`, `PROJECT_BLUEPRINT.md`.
