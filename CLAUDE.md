# ATLAS PROJECT — READ FIRST

## Quick Context
Building Atlas — a Personal Intelligence Organization for traders. Not a chatbot. Multiple AI departments that debate, learn from failure, and improve daily.

## Critical Files
- **Full project plan**: `/home/alvin/.claude/projects/-home-alvin/memory/project_atlas_master_plan.md` — READ THIS. Contains architecture, servers, training status, roadmap, everything.
- **Frontend source**: `/tmp/surgetradeai/` (this repo)
- **AI brain source**: On 207.148.9.130 at `/var/www/aitrading/ai-engine/atlas_org/`
- **GitHub**: github.com/surge1972/aibrain

## Servers
- **144.202.31.106** — This server. Frontend source code lives here. NOT the deploy target.
- **207.148.9.130** — AI server. Ollama, FastAPI (port 5000), deploy target for surgetradeai.surgechain.io. SSH works: `ssh root@207.148.9.130`
- **45.63.76.184** — Master CLOB server.

## Deploy SurgeOS
```bash
cd /tmp/surgetradeai && ./deploy.sh
```
This builds and SCPs to 207.148.9.130. NEVER deploy to 144.202.31.106.

## CEO
Farida. Direct, fast-paced, visionary. Wants results, not explanations. Has an advisor who provides detailed architecture guidance — take their feedback seriously.

## Current State (June 2026)
- Training sprint running on RunPod GPU (RTX 4090, $0.70/hr)
- 5 Intelligence phases + 6 Trading Org phases built (11 total, 441 exercises)
- Observer Infrastructure designed but not built — next priority
- Frontend: Atlas Canvas with pulse ring, 7 workspace icons, Intelligence dashboard with live prices
- Model: surge-atlas-v2 (Qwen 2.5 3B fine-tuned, 1.8GB GGUF)
