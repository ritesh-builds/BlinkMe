# ⚡ BlinkMe — Pan-Indic Quick Commerce Search & Catalog Platform

A full-stack, Blinkit-inspired 10-minute grocery search and ingestion engine built for Indian languages, Hinglish transliterations, mobile typos, and conversational shopping intents — scoped per hyperlocal dark store and pincode.

---

## 🌟 Key Features

| Capability | How It Works | Example / Source |
|---|---|---|
| **Pan-Indic & Hinglish Hybrid Search** | Combines Typesense keyword + typo tolerance (`num_typos: 2`) with 1024-dim `bge-m3` vector similarity (`alpha: 0.65`) | `"doodh"`, `"दूध"`, `"paal"`, `"பால்"`, `"batata"`, `"बटाटा"` ([`src/search/search.service.ts`](src/search/search.service.ts)) |
| **Conversational Query Parser** | Extracts brand, pack size, and price constraints directly from natural queries | `"amul doodh 1 litre 60 se kam"` → Brand, Size & `price<=60` ([`src/search/query-parser.ts`](src/search/query-parser.ts)) |
| **Lifestyle Intent Detection** | Maps conversational intent phrases into expanded multi-category grocery bundles | `"mujhe chai peeni hai"` → tea, milk, sugar, biscuits ([`src/search/intents.ts`](src/search/intents.ts)) |
| **Hyperlocal Dark Stores** | Maps 6-digit Indian pincodes to dark stores and filters search results per store inventory | Delhi NCR, Bengaluru, Mumbai ([`src/locations/stores.ts`](src/locations/stores.ts)) |
| **Fail-Closed Tag Safety Gate** | Curated grocery KB passes fast-path; all other tags are evaluated by an LLM judge that fails closed on error/timeout | [`src/ai/tagging/tag-guard.ts`](src/ai/tagging/tag-guard.ts), [`src/ai/tagging/kb.ts`](src/ai/tagging/kb.ts) |
| **Admin-Moderated Suggested Tags** | Semantic (vector-only) shopper hits are recorded as candidates and go live **only** after Admin approval + safety gate check | [`src/analytics/suggestions.ts`](src/analytics/suggestions.ts) |
| **Background Query Rewrite** | Multi-word Hinglish queries are rewritten via Ollama in the background and cached in Redis for 7 days | [`src/ai/query-rewrite.ts`](src/ai/query-rewrite.ts) |
| **Next.js 16 Storefront & Admin Studio** | Responsive storefront (`/`, `/search`) with pincode modal, autocomplete, filter chips & cart drawer; plus Admin Studio (`/admin`) | [`frontend/blink-me/`](frontend/blink-me/) |

---

## 🏗️ Architecture & Event Pipeline

```text
Next.js 16 Frontend (:3000) ──REST/JSON──▶ Fastify 5 API (:5004)
                                                │
       ┌────────────────────────────────────────┴────────────────────────────────────────┐
       ▼                                                                                 ▼
  Admin "POST /products" (HTTP 202)                                           Shopper "GET /search"
       │                                                                                 │
       ▼                                                                                 ▼
  [blinkme.products.ingest]                                           Query Parser + Intent + Redis Rewrite
       │  (qc-ingest worker)                                                             │
       ▼                                                                                 ▼
  MongoDB (status: pending) ──▶ [blinkme.products.enrich]                Typesense Hybrid Search (`blinkme_products`)
                                     │  (qc-enrich worker)                               │
                                     ├─▶ Rules + Gemma 3 + Tag Guard                     ▼
                                     ├─▶ BGE-M3 1024-dim Vector               [blinkme.search.events]
                                     └─▶ 3 failures ──▶ *.enrich.dlq                     │  (qc-analytics worker)
                                     │                                                   ▼
                                     ▼                                        MongoDB (`events_raw`, `stats_daily`)
                            [blinkme.products.index]                          Redis (HyperLogLog visitors, live ticker)
                                     │  (qc-index worker)                     AI Tag Candidates (`tag_candidates`)
                                     ▼
                            Typesense Alias Upsert ──▶ MongoDB (status: indexed)
```

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | Next.js `16.4.3`, React `19.3.0`, TypeScript, Tailwind CSS `v4` | Storefront (`/`, `/search`) & Admin Studio (`/admin`) |
| **Backend API** | Fastify `5`, TypeScript, Zod, Pino | Search, events, locations, catalog ingestion & analytics APIs (`:5004`) |
| **Queue / Streaming** | Redpanda (Kafka-compatible), `kafkajs` | Async 4-worker product ingestion & search analytics pipeline |
| **Search Engine** | Typesense `27.1` | Hybrid keyword + vector search (`blinkme_products` alias) |
| **Primary Database** | MongoDB `7.0` (native driver) | Products catalog, embeddings, daily analytics rollups, tag candidates |
| **Cache & Live State** | Redis `7` (`ioredis`, DB `1`) | Query rewrites, live search ticker, top/zero-result sets, HyperLogLog visitors, AI settings |
| **Local AI** | Ollama (`gemma3:latest`, `bge-m3:latest`) | Indic tag generation, safety gate judge, query rewrite & 1024-dim embeddings |

---

## 📁 Project Structure

```text
BlinkMe/
├── frontend/
│   └── blink-me/                  # Next.js 16 App Router frontend (:3000)
│       └── src/
│           ├── app/               # Storefront (/), Search (/search), Admin (/admin)
│           ├── components/        # Header, LocationModal, CategoryPills, ProductCard, CartDrawer, TagPillGroup
│           ├── context/           # CartContext, LocationContext
│           └── lib/               # Typed API client & contracts
├── infra/
│   ├── kafka/compose.yaml         # Redpanda broker (:9092, :9644)
│   ├── mongo/compose.yaml         # MongoDB 7.0 (:27017)
│   └── typesense/compose.yaml     # Typesense 27.1 (:8108) + Redis 7 (:6379)
├── scripts/
│   └── seed-products.ts           # 260-item pan-Indic grocery catalog seeder (--count=N)
└── src/
    ├── ai/                        # AI config, health check, query rewrite, tagging rules, KB & tag-guard
    ├── analytics/                 # Dashboard queries, event types, AI suggested tag moderation
    ├── bootstrap/                 # Env loader, MongoDB, Redis, Kafka, Typesense, Ollama, shutdown, self-check
    ├── catalog/                   # Quick-commerce grocery aisles
    ├── locations/                 # Cities, pincodes & dark store mappings
    ├── search/                    # Query parser, intents, hybrid search service, reindex & Hit@1 eval
    ├── seed/                      # Traffic seeder & wrappers
    ├── workers/                   # ingest, enrich, index, analytics Kafka consumers
    ├── app.ts                     # Fastify routes & CORS registration
    ├── server.ts                  # API + background workers entrypoint
    └── workers.ts                 # Standalone Kafka worker pool entrypoint
```

---

## ⚙️ Setup & Local Run Order

### Prerequisites
- **Node.js** (v20+ / v24 recommended) & **pnpm**
- **Docker** & Docker Compose
- **Ollama** running locally on `http://127.0.0.1:11434`

### 1. Install Dependencies & Pull AI Models

```powershell
pnpm install
pnpm --dir frontend/blink-me install
ollama pull gemma3:latest
ollama pull bge-m3:latest
```

Copy `.env.example` to `.env` and adjust values if needed (defaults work for local Docker + Ollama).

### 2. Start Infrastructure Containers

```powershell
pnpm infra:up
```

*(Starts Redpanda/Kafka on `:9092`, Typesense on `:8108`, Redis on `:6379`, and MongoDB on `:27017`. Use `pnpm infra:down` to stop.)*

### 3. Verify & Seed Data

| Step | Command | Description |
|---|---|---|
| 1 | `pnpm ai:check` | Verifies Ollama LLM (`gemma3`) & embedding model (`bge-m3`) |
| 2 | `pnpm check` | Runs core self-checks for query parser, intent engine & rule tags |
| 3 | `pnpm dev` | Starts Fastify API on `http://localhost:5004` + all 4 Kafka workers |
| 4 | `pnpm seed -- --count=100` | Publishes sample products (up to 260) into `blinkme.products.ingest` |
| 5 | `pnpm reindex` | Rebuilds Typesense collection with embeddings and switches `blinkme_products` alias |
| 6 | `pnpm seed:traffic` | Seeds sample search & zero-result counters in MongoDB + Redis |
| 7 | `pnpm eval:search` | Runs Hit@1 search accuracy benchmark across Indic scripts, Hinglish & typos |

*(You can also run Kafka workers separately with `pnpm workers`.)*

### 4. Start the Next.js Frontend

In a separate terminal:

```powershell
cd frontend/blink-me
pnpm run dev
```

Open:
- **Customer Storefront:** `http://localhost:3000`
- **Admin Studio:** `http://localhost:3000/admin`
- **Backend API:** `http://localhost:5004`

---

## 🔌 Backend API Endpoints (`:5004`)

| Method & Route | Description |
|---|---|
| `GET /health`, `GET /ready` | Server liveness and readiness status |
| `GET /search?q=&pincode=&storeId=&page=&ignore=` | Hybrid keyword + vector search with parsed filters & intent matching |
| `GET /search/suggest?q=&storeId=` | Prefix autocomplete suggestions for the header dropdown |
| `GET /search/popular?storeId=` | Trending categories & popular keywords for empty search state |
| `POST /events` | Publishes shopper search, click, and add-to-cart events to Kafka |
| `GET /locations/cities`, `/stores`, `/resolve?pincode=`, `/search?q=` | City list, dark store directory, and 6-digit pincode resolution |
| `GET /products`, `GET /products/:id`, `GET /products/categories` | Paginated product catalog, product detail, and aisle list |
| `POST /products` | Queues a new product onto `blinkme.products.ingest` (returns `202 Accepted`) |
| `POST /products/preview-tags` | Previews rule-based (`mode: "rules"`) or full LLM + safety-gated tags (`mode: "full"`) |
| `GET /analytics/overview?city=` | Live search metrics, unique shoppers (HyperLogLog), top/zero searches & live ticker |
| `GET /analytics/suggestions` | Lists pending AI suggested tag candidates |
| `POST /analytics/suggestions/approve`, `/reject` | Approves (after Tag Safety Gate) or rejects a tag candidate |
| `GET /settings/ai`, `PUT /settings/ai` | Reads or switches active LLM/embedding config live in Redis |

---

## 🔐 Key Environment Variables

Configured in [`src/bootstrap/env.ts`](src/bootstrap/env.ts):

- **Server:** `PORT` (`5004`), `NODE_ENV`, `LOG_LEVEL`, `ADMIN_KEY`
- **MongoDB:** `MONGO_URI` (`mongodb://127.0.0.1:27017/blinkme`), `DB_NAME` (`blinkme`)
- **Redis:** `REDIS_URL` (`redis://127.0.0.1:6379/1`)
- **Kafka:** `KAFKA_BROKERS` (`127.0.0.1:9092`), `KAFKA_CLIENT_ID` (`blinkme`), `KAFKA_TOPIC_PREFIX` (`blinkme.`)
- **Typesense:** `TYPESENSE_URL` (`http://127.0.0.1:8108`), `TYPESENSE_API_KEY`, `TYPESENSE_COLLECTION_PREFIX` (`blinkme_`)
- **AI / Ollama:** `OLLAMA_URL` (`http://127.0.0.1:11434`), `AI_LLM_PROVIDER`, `AI_LLM_MODEL` (`gemma3:latest`), `AI_EMBED_PROVIDER`, `AI_EMBED_MODEL` (`bge-m3:latest`), `AI_EMBED_DIMS` (`1024`)
- **Frontend (`frontend/blink-me`):** `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:5004`)
