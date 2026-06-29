# FuncForge

> A dynamic Node.js web platform that unifies the deployment, monitoring, and lifecycle
> management of serverless functions across **AWS Lambda**, **Azure Functions**, and
> **Google Cloud Functions**.

FuncForge gives developers a single pane of glass for multi-cloud serverless
infrastructure — write code once, deploy anywhere, and visualize operational telemetry
in real time.

## Features

| Priority | Feature | Status |
|----------|---------|--------|
| P0 | Multi-cloud auth & encrypted credential vault (AWS / Azure / GCP) | ✅ |
| P0 | Function CRUD with Monaco code editor | ✅ |
| P0 | Basic deployment to any cloud provider | ✅ |
| P0 | Manual test-invoke from the UI | ✅ |
| P0 | Basic invocation metrics (count, errors, duration) | ✅ |
| P1 | Drag-and-drop pipeline builder (React Flow) | ✅ |
| P1 | Semantic versioning with automated rollback | ✅ |
| P1 | Environment templates (dev / staging / production) | ✅ |
| P1 | Auto-scaling config controls (concurrency, memory, timeout) | ✅ |
| P2 | Cost analytics dashboard | ✅ |
| P2 | Cold-start insights with recommendations | ✅ |
| P2 | 3rd-party integration nodes (Slack, Twilio, Stripe, Webhook) | ✅ |
| P2 | Real-time dashboards via WebSockets (Socket.IO) | ✅ |

## Architecture

```
funcforge/
├── apps/
│   ├── api/          NestJS + Prisma + Socket.IO + BullMQ workers
│   └── web/          Next.js 15 + React 19 + Tailwind + React Flow
└── packages/
    └── shared/       Shared TypeScript types & constants
```

### Tech Stack

- **Backend**: NestJS 10, TypeScript, Prisma (SQLite for dev, PostgreSQL in prod),
  BullMQ + Redis for deployment jobs, Socket.IO for real-time metrics, JWT auth,
  AES-256-GCM encrypted credential vault.
- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS, TanStack Query,
  Zustand, React Flow (drag-and-drop pipeline builder), Recharts, Monaco Editor,
  Socket.IO client.
- **Cloud SDKs**: Pluggable adapter pattern with AWS / Azure / GCP adapters. The
  adapters ship with simulation mode so the platform is fully functional without
  real cloud accounts — swap in the official SDKs for production deployments.

### Component Breakdown

1. **Web client** — SPA with dashboard, function editor, and visual pipeline builder.
2. **Core API** — Centralized RESTful service handling business logic, validation,
   and database transactions.
3. **Deployment orchestrator** — Background worker (`apps/api/src/worker.ts`)
   consuming BullMQ jobs to package code, apply templates, and execute deployments.
4. **Metrics aggregator** — Scheduled service polling cloud provider APIs and
   writing time-series metrics, pushing updates over WebSockets.

## Getting Started

### Prerequisites

- Node.js 20+
- Redis (optional for background workers; API degrades gracefully without it)

### Install

```bash
npm install
npm run db:generate
npm run db:push      # creates SQLite dev.db
```

### Run

```bash
npm run dev          # starts API (4000) + Web (3000) via turbo
```

In a separate terminal for the background worker:

```bash
cd apps/api && npm run worker
```

Open http://localhost:3000 and sign up to create your organization.

### Environment Variables

Copy the example files and fill in real values for production:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

See `apps/api/.env.example` and `apps/web/.env.example` for all options.

## API Reference

Base URL: `http://localhost:4000/api`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/signup` | Register org + user |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/auth/me` | Current user |
| GET | `/functions` | List functions |
| POST | `/functions` | Create function |
| GET | `/functions/:id` | Function details + versions |
| PUT | `/functions/:id` | Update metadata |
| DELETE | `/functions/:id` | Delete function |
| GET | `/functions/:id/versions` | List versions |
| POST | `/functions/:id/versions` | Create new version |
| POST | `/functions/:id/invoke` | Test-invoke function |
| POST | `/functions/:id/deploy` | Trigger deployment |
| GET | `/functions/:id/deployments` | Deployment history |
| POST | `/functions/:id/rollback` | Rollback to previous version |
| GET | `/functions/:id/metrics?hours=24` | Time-series metrics |
| GET | `/metrics/cost` | Org-wide cost summary |
| GET | `/metrics/cold-starts` | Cold-start insights |
| GET/POST/PUT/DELETE | `/pipelines[/:id]` | Pipeline CRUD |
| GET/POST/DELETE | `/credentials[/:id]` | Credential vault |
| GET | `/env-templates` | Environment templates |
| GET | `/env-templates/:env/:provider` | Specific template |
| GET/POST/PATCH/DELETE | `/projects[/:id]` | Project grouping |
| GET/PATCH | `/orgs/me` | Organization |

### Example

```bash
# Signup
curl -X POST http://localhost:4000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"me@x.dev","password":"password123","orgName":"Acme"}'

# Create a function (use returned accessToken)
curl -X POST http://localhost:4000/api/functions \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"name":"hello","runtime":"nodejs18","cloudTarget":"aws"}'

# Deploy
curl -X POST http://localhost:4000/api/functions/<ID>/deploy \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"versionId":"<VERSION_ID>","environment":"production","rollbackOnError":true}'
```

## Testing

```bash
npm test            # unit + e2e API tests (Jest)
npm run test:e2e    # Playwright browser tests (web)
npm run lint
npm run typecheck
```

- **Unit**: Jest for backend services, controllers, and utilities; frontend stores/utils.
- **Integration**: Supertest against the NestJS app with an ephemeral SQLite DB.
- **E2E**: Playwright simulating signup → dashboard navigation.

## Deployment (DevOps)

### CI/CD (GitHub Actions)

A reference workflow runs `lint`, `test`, `typecheck`, builds both apps, and pushes
images to GHCR on PRs. See `.github/workflows/ci.yml`.

### Hosting

- **Frontend**: Vercel (optimized for Next.js) or AWS Amplify.
- **Backend**: AWS ECS with Fargate behind an Application Load Balancer.
- **Database**: Amazon RDS for PostgreSQL (multi-AZ, automated backups).
- **Redis**: ElastiCache for BullMQ queues.

### Monitoring

- APM & logs: Datadog
- Error tracking: Sentry (frontend + backend)
- Uptime: Pingdom

## Data Model

`Organization → User / CloudCredential / Project / Function / Pipeline / MetricPoint`
`Function → FunctionVersion (immutable snapshots) → Deployment`

See `apps/api/prisma/schema.prisma` for the full schema.

## Roadmap

- AI-assisted code generation (LLM boilerplate in the editor)
- Edge deployment support (Cloudflare Workers, Fastly Compute)
- Custom runtime support (bring-your-own container)
- Policy-as-code integration (Open Policy Agent)
- Community marketplace for pipeline templates & integration nodes

## License

Private — © FuncForge. All rights reserved.