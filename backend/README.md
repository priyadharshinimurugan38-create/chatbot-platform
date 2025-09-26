# Chatbot Platform - Backend

## Setup
1. Copy `.env.example` to `.env` and fill values.
2. `npm install`
3. `npx prisma generate`
4. `npx prisma migrate dev --name init`
5. `npm run dev`

## Endpoints
- POST /auth/register
- POST /auth/login
- POST /projects
- GET /projects
- GET /projects/:id
- POST /projects/:id/prompts
- GET /projects/:id/prompts
- POST /projects/:id/chat
- POST /projects/:id/files
