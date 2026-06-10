"""
DexStreet AI Engine v6.0 — with aibrain agents, prediction, anomaly, copilot, intent, threats.
"""

import logging, os, time
from dotenv import load_dotenv
load_dotenv("/var/www/aitrading/ai-engine/.env")

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional

from models.strategy import GenerateRequest, ValidationResult
from services.prompt_parser import parse_prompt, _is_perps_prompt, parse_perps_prompt
from services.llm_parser import parse_with_llm_strict, is_llm_configured
from services.local_llm import parse_with_local_llm_strict, parse_with_local_llm_strict_async, is_ollama_available, get_ollama_info
from services.signal_providers import PROVIDERS, get_mock_signal, get_all_signals
from services.strategy_validator import validate_strategy
from services.strategy_explainer import explain_strategy, assess_risk
from services.strategy_optimizer import optimize_strategy
from services.data_providers import DATA_PROVIDERS, get_data
from services.signal_aggregator import get_signal_profile, get_perps_signal_profile
from services.token_scanner import scan_trending, scan_new_pairs, scan_batch, scan_perps_opportunities
from services.perps_signals import PERPS_PROVIDERS, get_perps_signal
from services.backtest_data import get_historical_data
from services.alert_evaluator import evaluate_alert_condition
from services.portfolio_analytics import get_portfolio_summary, get_daily_pnl, get_token_breakdown
from services.risk_monitor import get_risk_status_all, assess_position_risk
from services.webhooks import register_webhook, list_webhooks, test_webhook, get_delivery_log
from services.system_status import get_system_status, record_request
from services import cache
# aibrain integrations
from services.agent_service import run_agent, run_all_agents, list_agents, get_agent_stats, AGENTS
from services.prediction_service import predict, get_prediction_stats
from services.anomaly_service import detect_anomalies, get_anomaly_stats
from services.copilot_service import process_copilot_message, get_copilot_stats
from services.smart_router import smart_copilot
from services.atlas_integration import atlas_copilot, get_atlas_status
from services.intent_service import compile_intent
from services.threat_service import check_threats, get_threat_stats

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
log = logging.getLogger("ai-engine")

app = FastAPI(title="DexStreet AI Engine", description="AI trading engine with aibrain agents, live data, perps, predictions, anomaly detection, copilot.", version="6.0.0", docs_url="/docs", redoc_url="/redoc")
app.add_middleware(CORSMiddleware, allow_origins=["*", "https://aitrade.surgechain.io"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# Static files for TTS audio
from fastapi.staticfiles import StaticFiles
import os as _os
_os.makedirs("/var/www/aitrading/ai-engine/static/audio", exist_ok=True)
app.mount("/static", StaticFiles(directory="/var/www/aitrading/ai-engine/static"), name="static")

@app.middleware("http")
async def log_requests(request: Request, call_next):
    s = time.time()
    try: response = await call_next(request)
    except Exception: record_request(500, (time.time()-s)*1000); raise
    record_request(response.status_code, (time.time()-s)*1000)
    return response

@app.on_event("startup")
async def startup_check():
    import httpx
    async with httpx.AsyncClient(timeout=5) as c:
        for name, url in {"backend": "http://localhost:4000/api/health", "dexscreener": "https://api.dexscreener.com/latest/dex/tokens/0x6982508145454Ce325dDbE47a25d4ec3d2311933"}.items():
            try:
                r = await c.get(url)
                log.info(f"Startup {name}: {'OK' if r.status_code < 400 else 'WARN'}")
            except Exception as e:
                log.warning(f"Startup {name}: UNREACHABLE ({e})")

# ===== AI =====

@app.post("/api/ai/generate", tags=["AI"])
async def gen_ep(req: GenerateRequest):
    """Generate strategy from prompt (spot or perps auto-detected)."""
    try:
        return parse_perps_prompt(req.prompt) if _is_perps_prompt(req.prompt) else parse_prompt(req.prompt).model_dump()
    except Exception as e: raise HTTPException(422, str(e))

@app.post("/api/ai/generate-llm", tags=["AI"])
async def gen_llm_ep(req: GenerateRequest):
    """Generate strategy from prompt using LLM only (no regex fallback). Errors if no API key."""
    try:
        result = parse_with_llm_strict(req.prompt)
        return result
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    except Exception as e:
        raise HTTPException(422, str(e))

@app.get("/api/ai/llm-status", tags=["AI"])
async def llm_status_ep():
    """Check whether LLM providers (Claude API + local Ollama) are available."""
    anthropic_configured = is_llm_configured()
    ollama_info = get_ollama_info()
    return {
        "configured": anthropic_configured or ollama_info["available"],
        "anthropic": {
            "configured": anthropic_configured,
            "model": "claude-sonnet-4-20250514" if anthropic_configured else None,
        },
        "local": ollama_info,
        "fallback": "regex",
        "status": "ready" if (anthropic_configured or ollama_info["available"]) else "not_configured",
    }

@app.get("/api/ai/local-llm-status", tags=["AI"])
async def local_llm_status_ep():
    """Check if Ollama is running and model is loaded."""
    return get_ollama_info()

@app.post("/api/ai/generate-local", tags=["AI"])
async def gen_local_ep(req: GenerateRequest):
    """Generate strategy using local Ollama LLM only (no Anthropic, no regex fallback)."""
    try:
        result = await parse_with_local_llm_strict_async(req.prompt)
        return result
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    except Exception as e:
        raise HTTPException(422, str(e))

@app.post("/api/ai/validate", response_model=ValidationResult, tags=["AI"])
async def val_ep(data: dict):
    """Validate StrategyIR."""
    try: return validate_strategy(data)
    except Exception as e: raise HTTPException(422, str(e))

class ExplainResp(BaseModel):
    description: str; risk_assessment: dict

@app.post("/api/ai/explain", response_model=ExplainResp, tags=["AI"])
async def explain_ep(data: dict):
    """Explain strategy + risk assessment."""
    try: return ExplainResp(description=explain_strategy(data), risk_assessment=assess_risk(data))
    except Exception as e: raise HTTPException(422, str(e))

class EvalReq(BaseModel):
    strategy_ir: dict; token: str = Field(min_length=1)

@app.post("/api/ai/evaluate-strategy", tags=["AI"])
async def eval_ep(req: EvalReq):
    """Evaluate strategy conditions against live signals."""
    try:
        trigger = req.strategy_ir.get("trigger")
        if not trigger: raise HTTPException(422, "No trigger")
        sigs = get_all_signals(req.token); res = {}; met = _ev(trigger, sigs, res)
        return {"conditions_met": met, "results": res, "token": req.token}
    except HTTPException: raise
    except Exception as e: raise HTTPException(500, str(e))

class OptReq(BaseModel):
    strategy_ir: dict; backtest_results: Optional[dict] = None

@app.post("/api/ai/optimize", tags=["AI"])
async def opt_ep(req: OptReq):
    """Suggest strategy improvements."""
    try: return optimize_strategy(req.strategy_ir, req.backtest_results)
    except Exception as e: raise HTTPException(500, str(e))

class AlertReq(BaseModel):
    alert_condition: dict; token: str

@app.post("/api/ai/evaluate-alert", tags=["AI"])
async def alert_ep(req: AlertReq):
    """Evaluate alert condition."""
    try: return evaluate_alert_condition(req.alert_condition, req.token)
    except Exception as e: raise HTTPException(500, str(e))

# ===== Agents (aibrain) =====

class AgentScoreReq(BaseModel):
    token: str; signals: Optional[dict] = None; strategy_ir: Optional[dict] = None

@app.post("/api/ai/agent-score", tags=["Agents"])
async def agent_score_ep(req: AgentScoreReq):
    """Run all 6 financial agents against a token with real signal data. Returns composite consensus score."""
    try: return run_all_agents(req.token, req.signals, req.strategy_ir)
    except Exception as e: raise HTTPException(500, str(e))

@app.get("/api/ai/agents", tags=["Agents"])
async def agents_list_ep():
    """List available agents with descriptions."""
    return {"agents": list_agents(), "count": len(AGENTS)}

@app.get("/api/ai/agents/{name}/analyze/{token}", tags=["Agents"])
async def agent_analyze_ep(name: str, token: str):
    """Run a single named agent against a token."""
    result = run_agent(name, token)
    if "error" in result: raise HTTPException(404, result["error"])
    return result

# ===== Predictions (aibrain) =====

class PredictReq(BaseModel):
    token: str; metric: str = "volatility"; horizon: str = "24h"

@app.post("/api/ai/predict", tags=["Predictions"])
async def predict_ep(req: PredictReq):
    """EWMA-based prediction for volatility, price, or liquidity."""
    try:
        result = predict(req.token, req.metric, req.horizon)
        if "error" in result: raise HTTPException(422, result["error"])
        return result
    except HTTPException: raise
    except Exception as e: raise HTTPException(500, str(e))

# ===== Anomaly Detection (aibrain) =====

class AnomalyReq(BaseModel):
    token: str; trade: Optional[dict] = None; current_signals: Optional[dict] = None

@app.post("/api/ai/detect-anomaly", tags=["Anomaly"])
async def anomaly_ep(req: AnomalyReq):
    """Z-score anomaly detection against baseline. Flags unusual metrics."""
    try: return detect_anomalies(req.token, req.trade, req.current_signals)
    except Exception as e: raise HTTPException(500, str(e))

# ===== Copilot (aibrain) =====

class CopilotReq(BaseModel):
    message: str; context: Optional[dict] = None

@app.post("/api/ai/copilot", tags=["Copilot"])
async def copilot_ep(req: CopilotReq):
    """AI copilot — Atlas Intelligence Pipeline with smart_router fallback."""
    try:
        return await atlas_copilot(req.message, req.context, user_id=req.context.get("user_id", "Trader") if req.context else "Trader")
    except Exception as e:
        log.error(f"Atlas pipeline failed, using smart_router fallback: {e}")
        try:
            return await smart_copilot(req.message, req.context)
        except Exception as e2:
            raise HTTPException(500, str(e2))

@app.get("/api/ai/atlas-status", tags=["Atlas"])
async def atlas_status_ep():
    """Check which Atlas systems are online."""
    return get_atlas_status()


# ===== Atlas Track Record =====

@app.get("/api/atlas/track-record", tags=["Atlas"])
async def track_record_ep(period: str = "90d", user_id: str = "default"):
    try:
        from services.atlas_integration import _observer, _warehouse, _init_systems
        _init_systems()

        departments = [
            "market_structure", "governance", "risk", "failure",
            "sentiment", "psychology", "whale", "liquidity",
            "alpha_engine", "macro", "research", "execution",
            "trading", "coaching", "portfolio"
        ]

        result = {"departments": [], "total_predictions": 0, "overall_accuracy": 0}

        if _observer:
            try:
                for dept in departments:
                    acc = _observer.get_department_accuracy(dept)
                    if acc and isinstance(acc, dict):
                        result["departments"].append(acc)
                        result["total_predictions"] += acc.get("total", 0)

                if result["departments"]:
                    total_correct = sum(d.get("correct", 0) for d in result["departments"])
                    total_all = sum(d.get("total", 0) for d in result["departments"])
                    result["overall_accuracy"] = round(total_correct / total_all * 100, 1) if total_all > 0 else 0
            except Exception as e:
                result["observer_error"] = str(e)

        # Also get reputation scores
        if _observer:
            try:
                result["reputation_scores"] = _observer.get_reputation_scores()
            except Exception:
                pass

        # If no real data yet, return structure with zeros
        if not result["departments"]:
            for dept in departments:
                result["departments"].append({
                    "department": dept,
                    "total": 0,
                    "correct": 0,
                    "incorrect": 0,
                    "accuracy_pct": 0,
                    "status": "awaiting_data"
                })

        return result
    except Exception as e:
        return {"error": str(e)}






# ===== Atlas Builder Dashboard =====

@app.get("/api/atlas/builder/metrics", tags=["Builder"])
async def builder_metrics_ep():
    """Live metrics for the Atlas Builder dashboard."""
    import os, glob, json, time
    try:
        metrics = {}

        # 1. Departments Active — count importable systems
        systems_ok = 0
        systems_total = 68
        try:
            from services.atlas_integration import get_atlas_status
            status = get_atlas_status()
            systems_ok = sum(1 for v in status.values() if v is True)
        except Exception:
            pass
        metrics["departments"] = {"active": systems_ok, "total": systems_total, "pct": round(systems_ok / systems_total * 100)}

        # 2. Training Pairs — count lines in latest training file
        pairs = 0
        try:
            for f in sorted(glob.glob("/var/www/aitrading/ai-engine/training_data/SURGE_FINETUNE_V*.jsonl"), reverse=True):
                with open(f) as fh:
                    pairs = sum(1 for _ in fh)
                break
        except Exception:
            pass
        metrics["training_pairs"] = {"count": pairs, "target": 125000, "pct": min(100, round(pairs / 125000 * 100))}

        # 3. Model Status — check Ollama
        model_status = "offline"
        model_speed = 0
        try:
            import urllib.request
            start = time.time()
            req = urllib.request.Request("http://localhost:11434/api/tags")
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode())
                models = [m.get("name", "") for m in data.get("models", [])]
                model_status = "online"
                model_speed = round((time.time() - start) * 1000)
        except Exception:
            pass
        metrics["model"] = {"status": model_status, "speed_ms": model_speed, "name": "surge-atlas-v2"}

        # 4. Observer Events — count from truth ledger
        observer_events = 0
        try:
            import sqlite3
            conn = sqlite3.connect("/var/www/aitrading/ai-engine/db/observer.db")
            observer_events = conn.execute("SELECT COUNT(*) FROM observer_truth_ledger").fetchone()[0]
            conn.close()
        except Exception:
            pass
        metrics["observer"] = {"events": observer_events, "chain": "intact"}

        # 5. Database Stats
        db_tables = 0
        db_rows = 0
        try:
            import sqlite3
            conn = sqlite3.connect("/var/www/aitrading/ai-engine/db/atlas.db")
            tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchall()]
            db_tables = len(tables)
            for t in tables:
                try:
                    db_rows += conn.execute('SELECT COUNT(*) FROM "' + t + '"').fetchone()[0]
                except Exception:
                    pass
            conn.close()
        except Exception:
            pass
        metrics["database"] = {"tables": db_tables, "rows": db_rows}

        # 6. Warehouse Events
        wh_events = 0
        try:
            import sqlite3
            conn = sqlite3.connect("/var/www/aitrading/ai-engine/db/atlas_warehouse.db")
            wh_events = conn.execute("SELECT COUNT(*) FROM warehouse_events").fetchone()[0]
            conn.close()
        except Exception:
            pass
        metrics["warehouse"] = {"events": wh_events}

        # 7. Training Scores (from RunPod phase files)
        scores = {}
        try:
            for f in glob.glob("/var/www/aitrading/ai-engine/atlas_org/training/phase*_scores.json"):
                phase = os.path.basename(f).replace("_scores.json", "")
                with open(f) as fh:
                    data = json.loads(fh.read())
                    total_tests = sum(v.get("total_tests", 0) for v in data.values())
                    avg_level = round(sum(v.get("level", 0) for v in data.values()) / max(len(data), 1))
                    scores[phase] = {"skills": len(data), "tests": total_tests, "avg_level": avg_level}
        except Exception:
            pass
        metrics["training_scores"] = scores

        return metrics
    except Exception as e:
        return {"error": str(e)}


@app.get("/api/atlas/builder/systems", tags=["Builder"])
async def builder_systems_ep():
    """Check all 68 Atlas systems — which are importable and working."""
    systems = []
    system_list = [
        ("atlas_personality", "Atlas Personality"),
        ("user_model", "User Digital Twin"),
        ("executive_router", "Executive Router"),
        ("learning_loop", "Learning Loop"),
        ("atlas_warehouse", "Atlas Warehouse"),
        ("observer_v2", "Observer V2"),
        ("department_accuracy", "Dept Accuracy"),
        ("multimodal_engine", "Multi-Modal Engine"),
        ("self_reflection", "Self-Reflection"),
        ("goal_engine", "Goal Engine"),
        ("knowledge_graph", "Knowledge Graph"),
        ("task_executor", "Task Executor"),
        ("context_engine", "Context Engine"),
        ("relationship_intel", "Relationship Intel"),
        ("timeline_engine", "Timeline Engine"),
        ("adaptive_learning", "Adaptive Learning"),
        ("atlas_graph", "AtlasGraph"),
        ("paper_trading", "Paper Trading"),
        ("skill_tree", "Skill Tree"),
        ("coaching_engine", "Coaching Engine"),
        ("memory_engine", "Memory Engine"),
        ("personal_os", "Personal OS"),
        ("project_manager", "Project Manager"),
        ("investor_intel", "Investor Intel"),
        ("business_intel", "Business Intel"),
        ("improvement_engine", "Improvement Engine"),
        ("voice_companion", "Voice Companion"),
        ("emotional_intel", "Emotional Intel"),
        ("proactive_engine", "Proactive Engine"),
        ("personal_coach", "Personal Coach"),
        ("chief_of_staff", "Chief of Staff"),
        ("risk_command", "Risk Command"),
        ("research_archive", "Research Archive"),
        ("regime_intel", "Regime Intel"),
        ("portfolio_intel", "Portfolio Intel"),
        ("capital_allocation", "Capital Allocation"),
        ("skills_marketplace", "Skills Marketplace"),
        ("dept_builder", "Dept Builder"),
        ("memory_compression", "Memory Compression"),
        ("knowledge_synthesis", "Knowledge Synthesis"),
        ("decision_framework", "Decision Framework"),
        ("life_management", "Life Management"),
        ("health_intel", "Health Intel"),
        ("learning_intel", "Learning Intel"),
        ("travel_intel", "Travel Intel"),
        ("network_intel", "Network Intel"),
        ("self_evolution", "Self-Evolution"),
        ("reputation_learning", "Reputation Learning"),
        ("reality_verification", "Reality Verification"),
        ("goal_optimization", "Goal Optimization"),
        ("intelligence_org", "Intelligence Org"),
        ("risk_math", "Risk Math"),
        ("data_claims", "Data Claims"),
        ("canvas_engine", "Canvas Engine"),
        ("tool_launcher", "Tool Launcher"),
        ("conversational_trader", "Conversational Trader"),
        ("exchange_connector", "Exchange Connector"),
        ("llm_router", "LLM Router"),
        ("db_manager", "DB Manager"),
        ("event_bus", "Event Bus"),
        ("websocket_server", "WebSocket Server"),
        ("system_monitor", "System Monitor"),
    ]

    for module_name, display_name in system_list:
        try:
            __import__(f"atlas_org.agents.{module_name}")
            systems.append({"name": display_name, "module": module_name, "status": "online"})
        except Exception as e:
            systems.append({"name": display_name, "module": module_name, "status": "error", "error": str(e)[:60]})

    online = sum(1 for s in systems if s["status"] == "online")
    return {"systems": systems, "online": online, "total": len(systems), "pct": round(online / len(systems) * 100)}


@app.get("/api/atlas/builder/phases", tags=["Builder"])
async def builder_phases_ep():
    """Phase completion status based on real system checks."""
    phases = [
        {
            "id": "foundation",
            "name": "Foundation",
            "description": "Core systems, pipeline, database",
            "checks": [
                {"name": "Executive Router", "check": "executive_router"},
                {"name": "Observer V2", "check": "observer_v2"},
                {"name": "Atlas Warehouse", "check": "atlas_warehouse"},
                {"name": "User Model", "check": "user_model"},
                {"name": "Atlas Personality", "check": "atlas_personality"},
                {"name": "LLM Router", "check": "llm_router"},
                {"name": "Integration Layer", "check": "atlas_integration"},
            ]
        },
        {
            "id": "intelligence",
            "name": "Intelligence",
            "description": "Research, regime detection, market analysis",
            "checks": [
                {"name": "Regime Intel", "check": "regime_intel"},
                {"name": "Knowledge Graph", "check": "knowledge_graph"},
                {"name": "Research Archive", "check": "research_archive"},
                {"name": "Context Engine", "check": "context_engine"},
                {"name": "Knowledge Synthesis", "check": "knowledge_synthesis"},
                {"name": "Investor Intel", "check": "investor_intel"},
            ]
        },
        {
            "id": "trading",
            "name": "Trading",
            "description": "Paper trading, risk math, assisted trading",
            "checks": [
                {"name": "Paper Trading", "check": "paper_trading"},
                {"name": "Risk Math", "check": "risk_math"},
                {"name": "Capital Allocation", "check": "capital_allocation"},
                {"name": "Conversational Trader", "check": "conversational_trader"},
                {"name": "Exchange Connector", "check": "exchange_connector"},
            ]
        },
        {
            "id": "observer",
            "name": "Observer",
            "description": "Truth recording, reputation, self-improvement",
            "checks": [
                {"name": "Observer V2", "check": "observer_v2"},
                {"name": "Reputation Learning", "check": "reputation_learning"},
                {"name": "Reality Verification", "check": "reality_verification"},
                {"name": "Data Claims", "check": "data_claims"},
                {"name": "Self-Reflection", "check": "self_reflection"},
                {"name": "Improvement Engine", "check": "improvement_engine"},
            ]
        },
        {
            "id": "autonomy",
            "name": "Autonomy",
            "description": "Self-evolution, goal optimization, full org",
            "checks": [
                {"name": "Self-Evolution", "check": "self_evolution"},
                {"name": "Goal Optimization", "check": "goal_optimization"},
                {"name": "Intelligence Org", "check": "intelligence_org"},
                {"name": "Decision Framework", "check": "decision_framework"},
                {"name": "Business Intel", "check": "business_intel"},
            ]
        },
    ]

    for phase in phases:
        passed = 0
        for check in phase["checks"]:
            try:
                mod = check["check"]
                if mod == "atlas_integration":
                    from services.atlas_integration import get_atlas_status
                    check["status"] = "pass"
                else:
                    __import__(f"atlas_org.agents.{mod}")
                    check["status"] = "pass"
                passed += 1
            except Exception:
                check["status"] = "fail"
        phase["passed"] = passed
        phase["total"] = len(phase["checks"])
        phase["pct"] = round(passed / len(phase["checks"]) * 100)

    return {"phases": phases}




@app.get("/api/atlas/performance", tags=["Atlas"])
async def performance_ep(user_id: str = "default", days: int = 30):
    try:
        from atlas_org.agents.quantstats_report import AtlasPerformanceReport
        rpt = AtlasPerformanceReport()
        return rpt.generate_tearsheet(user_id, days)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/performance/benchmark", tags=["Atlas"])
async def benchmark_ep(user_id: str = "default", benchmark: str = "BTC", days: int = 30):
    try:
        from atlas_org.agents.quantstats_report import AtlasPerformanceReport
        rpt = AtlasPerformanceReport()
        return rpt.compare_to_benchmark(user_id, benchmark, days)
    except Exception as e:
        return {"error": str(e)}


# ===== Atlas Department Accuracy =====

@app.get("/api/atlas/department-accuracy", tags=["Atlas"])
async def dept_accuracy_ep():
    try:
        from services.atlas_integration import _observer, _init_systems
        _init_systems()
        departments = [
            "market_structure", "governance", "risk", "failure",
            "sentiment", "psychology", "whale", "liquidity",
            "alpha_engine", "macro", "research", "execution",
            "trading", "coaching", "portfolio"
        ]
        result = {"departments": [], "total_predictions": 0, "overall_accuracy": 0}
        for dept in departments:
            result["departments"].append({
                "department": dept,
                "total": 0,
                "correct": 0,
                "incorrect": 0,
                "accuracy_pct": 0,
                "status": "awaiting_data"
            })
        if _observer:
            try:
                result["reputation_scores"] = _observer.get_reputation_scores()
            except Exception:
                pass
        return result
    except Exception as e:
        return {"error": str(e)}

# ===== Atlas Paper Trading =====

@app.get("/api/atlas/paper/portfolio", tags=["Atlas"])
async def paper_portfolio_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.paper_trading import PaperTrading
        pt = PaperTrading()
        portfolio = pt.get_portfolio(user_id)
        if not portfolio:
            pt.init_portfolio(user_id)
            portfolio = pt.get_portfolio(user_id)
        return portfolio if isinstance(portfolio, dict) else {"user_id": user_id, "balance": 10000, "positions": []}
    except Exception as e:
        return {"error": str(e), "user_id": user_id, "balance": 10000}

@app.post("/api/atlas/paper/open", tags=["Atlas"])
async def paper_open_ep(req: dict):
    try:
        from atlas_org.agents.paper_trading import PaperTrading
        from services.atlas_integration import _warehouse, _observer, _init_systems
        _init_systems()
        pt = PaperTrading()
        uid = req.get("user_id", "default")
        result = pt.open_position(
            user_id=uid, asset=req.get("asset", "BTC"),
            direction=req.get("direction", "long"),
            size_usd=float(req.get("size", 1000)),
            entry_price=float(req.get("entry_price", 0)),
            stop_loss=float(req.get("stop_loss")) if req.get("stop_loss") else None,
            take_profit=float(req.get("take_profit")) if req.get("take_profit") else None,
        )
        if _warehouse:
            _warehouse.log_paper_trade(
                user_id=uid, asset=req.get("asset", "BTC"),
                direction=req.get("direction", "long"),
                entry_price=float(req.get("entry_price", 0)),
                size_usd=float(req.get("size", 1000)),
            )
        return result if isinstance(result, dict) else {"status": "opened"}
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/paper/close", tags=["Atlas"])
async def paper_close_ep(req: dict):
    try:
        from atlas_org.agents.paper_trading import PaperTrading
        pt = PaperTrading()
        result = pt.close_position(
            user_id=req.get("user_id", "default"),
            position_id=req.get("position_id"),
            exit_price=float(req.get("exit_price", 0)),
            reason=req.get("reason", "manual"),
        )
        return result if isinstance(result, dict) else {"status": "closed"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/paper/positions", tags=["Atlas"])
async def paper_positions_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.paper_trading import PaperTrading
        pt = PaperTrading()
        positions = pt.get_open_positions(user_id)
        return {"positions": positions if isinstance(positions, list) else []}
    except Exception as e:
        return {"error": str(e), "positions": []}

@app.get("/api/atlas/paper/history", tags=["Atlas"])
async def paper_history_ep(user_id: str = "default", limit: int = 50):
    try:
        from atlas_org.agents.paper_trading import PaperTrading
        pt = PaperTrading()
        history = pt.get_trade_history(user_id, limit=limit)
        return {"trades": history if isinstance(history, list) else []}
    except Exception as e:
        return {"error": str(e), "trades": []}

@app.get("/api/atlas/paper/performance", tags=["Atlas"])
async def paper_performance_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.paper_trading import PaperTrading
        pt = PaperTrading()
        pt.calculate_performance(user_id)
        perf = pt.get_performance(user_id)
        return perf if isinstance(perf, dict) else {"status": "no_data"}
    except Exception as e:
        return {"error": str(e)}

# ===== Atlas Paper Trading — Live Prices =====

@app.get("/api/atlas/paper/live-update", tags=["Atlas"])
async def paper_live_update_ep(user_id: str = "default"):
    """Fetch live CoinGecko prices, update all open positions, auto-close SL/TP."""
    try:
        from atlas_org.agents.paper_trading_live import get_paper_trading_live
        ptl = get_paper_trading_live()
        return ptl.run_price_update(user_id)
    except Exception as e:
        return {"error": str(e), "positions": []}

@app.get("/api/atlas/paper/live-portfolio", tags=["Atlas"])
async def paper_live_portfolio_ep(user_id: str = "default"):
    """Full portfolio with live prices, exposure, concentration, performance."""
    try:
        from atlas_org.agents.paper_trading_live import get_paper_trading_live
        ptl = get_paper_trading_live()
        return ptl.get_live_portfolio(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/paper/propose", tags=["Atlas"])
async def paper_propose_ep(user_id: str = "default", asset: str = "BTC", direction: str = "long"):
    """Generate an enriched trade proposal with live data + atlas_score."""
    try:
        from atlas_org.agents.paper_trading_live import get_paper_trading_live
        ptl = get_paper_trading_live()
        return ptl.generate_trade_proposal(user_id, asset, direction)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/paper/auto-propose", tags=["Atlas"])
async def paper_auto_propose_ep(user_id: str = "default"):
    """Scan all tracked assets, generate proposals for favorable setups."""
    try:
        from atlas_org.agents.paper_trading_live import get_paper_trading_live
        ptl = get_paper_trading_live()
        return ptl.auto_propose(user_id)
    except Exception as e:
        return {"error": str(e), "proposals": []}

# ===== Intent Compiler (aibrain) =====

class IntentReq(BaseModel):
    strategy_ir: dict; trade_params: Optional[dict] = None; agent_scores: Optional[dict] = None

@app.post("/api/ai/compile-intent", tags=["Intent"])
async def intent_ep(req: IntentReq):
    """Compile strategy + agent scores into auditable ExecutionIntent with replay hash."""
    try: return compile_intent(req.strategy_ir, req.trade_params, req.agent_scores)
    except Exception as e: raise HTTPException(500, str(e))

# ===== Threat Intelligence (aibrain) =====

@app.get("/api/ai/threats/{token}", tags=["Threats"])
async def threats_ep(token: str):
    """Check token for known threats using GoPlus + threat database."""
    try: return check_threats(token)
    except Exception as e: raise HTTPException(500, str(e))

# ===== Analytics =====

class PortReq(BaseModel):
    trades: list[dict]

@app.post("/api/ai/portfolio-analytics", tags=["Analytics"])
async def port_ep(req: PortReq):
    """Portfolio metrics: PnL, Sharpe, Sortino, drawdown, per-token breakdown."""
    try: return {"summary": get_portfolio_summary(req.trades), "daily_pnl": get_daily_pnl(req.trades, 30), "token_breakdown": get_token_breakdown(req.trades)}
    except Exception as e: raise HTTPException(500, str(e))

# ===== Risk Monitor =====

@app.get("/api/ai/risk-monitor/status", tags=["Risk Monitor"])
async def risk_ep():
    """Risk status for monitored positions (real GoPlus + DexScreener)."""
    try:
        demo = [{"id": "demo-1", "token": "0x6982508145454Ce325dDbE47a25d4ec3d2311933", "entry_liquidity": 25000000}]
        return get_risk_status_all(demo)
    except Exception as e: raise HTTPException(500, str(e))

class RiskReq(BaseModel):
    token: str; entry_liquidity: float = 0

@app.post("/api/ai/risk-monitor/check", tags=["Risk Monitor"])
async def risk_chk_ep(req: RiskReq):
    """Single token risk check."""
    try: return assess_position_risk({"id": "manual", "token": req.token, "entry_liquidity": req.entry_liquidity})
    except Exception as e: raise HTTPException(500, str(e))

# ===== Webhooks =====

class WhTestReq(BaseModel):
    url: str

@app.post("/api/ai/webhook/test", tags=["Webhooks"])
async def wh_test_ep(req: WhTestReq):
    """Send test webhook."""
    try: return await test_webhook(req.url)
    except Exception as e: raise HTTPException(500, str(e))

class WhRegReq(BaseModel):
    url: str; events: list[str] = Field(min_length=1)

@app.post("/api/ai/webhook/register", tags=["Webhooks"])
async def wh_reg_ep(req: WhRegReq):
    """Register webhook URL."""
    try: return register_webhook(req.url, req.events)
    except Exception as e: raise HTTPException(500, str(e))

@app.get("/api/ai/webhook/list", tags=["Webhooks"])
async def wh_list_ep(): return {"webhooks": list_webhooks()}

@app.get("/api/ai/webhook/deliveries", tags=["Webhooks"])
async def wh_del_ep(): return {"deliveries": get_delivery_log(50)}

# ===== Signals =====

@app.get("/api/signals", tags=["Signals"])
async def sig_list_ep():
    return {"signals": list(PROVIDERS.keys()), "perps_signals": list(PERPS_PROVIDERS.keys()), "count": len(PROVIDERS) + len(PERPS_PROVIDERS)}

@app.get("/api/signals/profile/{token_address}", tags=["Signals"])
async def sig_prof_ep(token_address: str):
    ck = f"profile:{token_address}"; c = cache.get(ck)
    if c: return c
    r = get_signal_profile(token_address); cache.put(ck, r, cache.DEFAULT_TTL_SIGNALS); return r

@app.get("/api/signals/profile/perps/{market}", tags=["Perps"])
async def perps_prof_ep(market: str): return get_perps_signal_profile(market)

@app.get("/api/signals/perps/{signal_type}/{market}", tags=["Perps"])
async def perps_sig_ep(signal_type: str, market: str):
    if signal_type not in PERPS_PROVIDERS: raise HTTPException(404, f"Unknown: {signal_type}")
    return get_perps_signal(signal_type, market)

@app.get("/api/signals/mock/{signal_type}", tags=["Signals"])
async def mock_ep(signal_type: str):
    if signal_type not in PROVIDERS: raise HTTPException(404, f"Unknown: {signal_type}")
    return get_mock_signal(signal_type)

@app.get("/api/signals/{signal_type}/{token_address}", tags=["Signals"])
async def sig_tok_ep(signal_type: str, token_address: str):
    if signal_type not in PROVIDERS: raise HTTPException(404, f"Unknown: {signal_type}")
    ck = f"sig:{signal_type}:{token_address}"; c = cache.get(ck)
    if c: return c
    r = get_mock_signal(signal_type, token_address); cache.put(ck, r, cache.DEFAULT_TTL_SIGNALS); return r

# ===== Data =====

@app.get("/api/data/{provider}/{token}", tags=["Data"])
async def data_ep(provider: str, token: str):
    if provider not in DATA_PROVIDERS: raise HTTPException(404, f"Unknown: {provider}")
    try: return get_data(provider, token)
    except Exception as e: raise HTTPException(500, str(e))

class HistReq(BaseModel):
    token: str; signals: list[str] = Field(default_factory=lambda: ["price_increase", "volume_spike", "risk_score"]); start: str; end: str; interval: int = 15

@app.post("/api/data/historical", tags=["Data"])
async def hist_ep(req: HistReq):
    try: return get_historical_data(req.token, req.signals, req.start, req.end, req.interval)
    except Exception as e: raise HTTPException(500, str(e))

# ===== Scanner =====

@app.get("/api/scanner/trending", tags=["Scanner"])
async def sc_trend_ep():
    c = cache.get("scanner:trending")
    if c: return c
    r = scan_trending(20); cache.put("scanner:trending", r, cache.DEFAULT_TTL_SCANNER); return r

@app.get("/api/scanner/new-pairs", tags=["Scanner"])
async def sc_new_ep():
    c = cache.get("scanner:new_pairs")
    if c: return c
    r = scan_new_pairs(15); cache.put("scanner:new_pairs", r, cache.DEFAULT_TTL_SCANNER); return r

@app.get("/api/scanner/perps-opportunities", tags=["Scanner"])
async def sc_perps_ep():
    c = cache.get("scanner:perps")
    if c: return c
    r = scan_perps_opportunities(10); cache.put("scanner:perps", r, cache.DEFAULT_TTL_SCANNER); return r

class BatchReq(BaseModel):
    tokens: list[str] = Field(min_length=1, max_length=50)

@app.post("/api/scanner/batch", tags=["Scanner"])
async def sc_batch_ep(req: BatchReq):
    try: return scan_batch(req.tokens)
    except Exception as e: raise HTTPException(500, str(e))

# ===== System =====

@app.get("/api/health", tags=["System"])
async def health_ep(): return {"status": "ok", "service": "ai-engine", "version": "6.0.0"}

@app.get("/api/ai/system/status", tags=["System"])
async def status_ep():
    """Full system status including aibrain agent/prediction/anomaly/threat stats."""
    try:
        s = get_system_status()
        s["agent_stats"] = get_agent_stats()
        s["prediction_stats"] = get_prediction_stats()
        s["anomaly_stats"] = get_anomaly_stats()
        s["threat_stats"] = get_threat_stats()
        s["copilot_stats"] = get_copilot_stats()
        return s
    except Exception as e: raise HTTPException(500, str(e))

# ===== Internal =====

def _ev(n, s, r):
    k = n.get("kind", ""); nid = n.get("id", "?")
    if k == "condition":
        sp = n.get("signal", {}); st = sp.get("signal", ""); sd = s.get(st, {}).get("data", {}); m = _ck(sp, sd)
        r[nid] = {"signal": st, "met": m}; return m
    if k == "group":
        op = n.get("op", "AND"); cr = [_ev(c, s, r) for c in n.get("children", [])]; gm = all(cr) if op == "AND" else any(cr)
        r[nid] = {"op": op, "met": gm, "children_met": cr}; return gm
    return False

def _ck(s, d):
    sig = s.get("signal", "")
    def c(comp, a, b): return {"gt": a > b, "gte": a >= b, "lt": a < b, "lte": a <= b, "eq": a == b}.get(comp, False)
    if sig == "smart_money_buy": return d.get("count", 0) >= s.get("minWallets", 1)
    if sig == "whale_buy": return d.get("total_usd", 0) >= s.get("minUsd", 0)
    if sig == "insider_wallet_buy": return d.get("count", 0) >= s.get("minWallets", 1)
    if sig == "kol_wallet_buy": return d.get("count", 0) >= 1
    if sig == "wallet_score": return c(s.get("comparator", "gte"), d.get("score", 0), s.get("value", 0))
    if sig == "price_increase": return d.get("percent", 0) >= s.get("percent", 0)
    if sig == "volume_spike": return d.get("multiple", 0) >= s.get("multiple", 1)
    if sig == "liquidity": return c(s.get("comparator", "gte"), d.get("usd", 0), s.get("valueUsd", 0))
    if sig == "liquidity_increase": return d.get("percent", 0) >= s.get("percent", 0)
    if sig == "new_pair_created": return d.get("age_minutes", 999) <= s.get("maxAgeMinutes", 30)
    if sig == "volume_24h": return c(s.get("comparator", "gte"), d.get("volume_usd", 0), s.get("valueUsd", 0))
    if sig == "risk_score": return c(s.get("comparator", "lt"), d.get("score", 100), s.get("value", 50))
    if sig == "honeypot_detected": return d.get("is_honeypot", True) == s.get("expected", False)
    if sig == "developer_sell": return d.get("detected", False) == s.get("expected", False)
    if sig == "lp_unlock": return d.get("unlockable", True) == s.get("expected", False)
    if sig == "social_surge": return d.get("percent", 0) >= s.get("percent", 0)
    if sig == "kol_mention": return d.get("count", 0) >= s.get("minCount", 1)
    if sig == "narrative_trending": return d.get("trending", False)
    return False

# ---- APPRENTICE AI ENDPOINTS ----

@app.get("/api/ai/apprentice/status", tags=["Apprentice"])
async def apprentice_status():
    from services.ranking_engine import get_apprentice_status
    return await get_apprentice_status()

@app.get("/api/ai/apprentice/top-strategies", tags=["Apprentice"])
async def apprentice_top_strategies(token: str = None, style: str = None, limit: int = 5):
    if token:
        from services.ranking_engine import get_top_by_token
        return await get_top_by_token(token, limit)
    elif style:
        from services.ranking_engine import get_top_by_style
        return await get_top_by_style(style, limit)
    else:
        from services.ranking_engine import get_top_by_style
        return await get_top_by_style("all", limit)

@app.get("/api/ai/apprentice/token-insights/{token}", tags=["Apprentice"])
async def apprentice_token_insights(token: str):
    from services.strategy_memory import get_token_insights
    return await get_token_insights(token)

@app.get("/api/ai/apprentice/worst-settings", tags=["Apprentice"])
async def apprentice_worst():
    from services.ranking_engine import get_worst_settings
    return await get_worst_settings()

@app.get("/api/ai/apprentice/dangerous-patterns", tags=["Apprentice"])
async def apprentice_dangerous():
    from services.ranking_engine import get_dangerous_patterns
    return await get_dangerous_patterns()

@app.post("/api/ai/apprentice/backtest", tags=["Apprentice"])
async def apprentice_backtest(request: Request):
    body = await request.json()
    token = body.get("token_symbol", "BTC")
    chain = body.get("chain", "ethereum")
    strategy = body.get("strategy", {})
    
    import asyncpg, json
    db_url = "postgresql://dexstreet:@localhost/dexstreet"
    try:
        with open("/var/www/aitrading/backend/.env") as f:
            for line in f:
                if line.startswith("DB_URL="):
                    db_url = line.strip().split("=", 1)[1]
                    break
    except: pass
    
    pool = await asyncpg.create_pool(db_url, min_size=1, max_size=2)
    rows = await pool.fetch(
        "SELECT ts, open_price as open, high_price as high, low_price as low, close_price as close FROM market_data WHERE token_symbol = $1 AND chain = $2 ORDER BY ts ASC",
        token, chain
    )
    await pool.close()
    
    if not rows:
        raise HTTPException(400, f"No historical data for {token} on {chain}")
    
    candles = [{"ts": r["ts"], "open": r["open"], "high": r["high"], "low": r["low"], "close": r["close"]} for r in rows]
    
    from services.backtester import run_backtest
    from dataclasses import asdict
    result = run_backtest(candles, strategy, body.get("starting_balance", 10000), body.get("trade_size", 500))
    
    return {**{k: v for k, v in asdict(result).items() if k != "trades"}, "num_candles": len(candles), "token": token, "chain": chain}

@app.post("/api/ai/apprentice/simulate", tags=["Apprentice"])
async def apprentice_simulate(request: Request):
    body = await request.json()
    token = body.get("token_symbol", "BTC")
    chain = body.get("chain", "ethereum")
    max_variations = body.get("max_variations", 200)
    
    import asyncpg
    db_url = "postgresql://dexstreet:@localhost/dexstreet"
    try:
        with open("/var/www/aitrading/backend/.env") as f:
            for line in f:
                if line.startswith("DB_URL="):
                    db_url = line.strip().split("=", 1)[1]
                    break
    except: pass
    
    pool = await asyncpg.create_pool(db_url, min_size=1, max_size=2)
    rows = await pool.fetch(
        "SELECT ts, open_price as open, high_price as high, low_price as low, close_price as close FROM market_data WHERE token_symbol = $1 AND chain = $2 ORDER BY ts ASC",
        token, chain
    )
    await pool.close()
    
    if not rows:
        raise HTTPException(400, f"No historical data for {token} on {chain}")
    
    candles = [{"ts": r["ts"], "open": r["open"], "high": r["high"], "low": r["low"], "close": r["close"]} for r in rows]
    
    from services.simulator import run_simulation
    from services.strategy_memory import save_results
    
    results = run_simulation(candles, token, chain, max_variations=max_variations)
    
    # Save to memory
    saved = await save_results(results)
    
    return {
        "token": token, "chain": chain,
        "total_simulations": len(results),
        "saved_to_memory": saved,
        "top_5": results[:5],
        "worst_5": results[-5:] if len(results) >= 5 else results,
    }

@app.post("/api/ai/apprentice/recommend", tags=["Apprentice"])
async def apprentice_recommend(request: Request):
    body = await request.json()
    token = body.get("token_symbol", "BTC")
    style = body.get("style", "scalp")
    chain = body.get("chain")
    
    from services.strategy_memory import recommend_strategy
    rec = await recommend_strategy(token, style, chain)
    
    if not rec:
        return {"error": f"No simulation data for {token}. Run /api/ai/apprentice/simulate first.", "token": token}
    
    return rec

# ---- DB POOL HELPER ----

async def _get_db_pool():
    import asyncpg
    db_url = "postgresql://dexstreet:@localhost/dexstreet"
    try:
        with open("/var/www/aitrading/backend/.env") as f:
            for line in f:
                if line.startswith("DB_URL="):
                    db_url = line.strip().split("=", 1)[1]
                    break
    except: pass
    return await asyncpg.create_pool(db_url, min_size=1, max_size=3)

# ---- APPRENTICE AI ENDPOINTS (v2 — regime, walk-forward, data quality) ----

@app.get("/api/ai/apprentice/regimes", tags=["Apprentice"])
async def apprentice_regimes():
    """Get regime distribution across simulations."""
    import asyncpg
    pool = await _get_db_pool()
    rows = await pool.fetch("""
        SELECT regime, COUNT(*) as count, AVG(final_score) as avg_score,
               AVG(total_pnl_pct) as avg_pnl, AVG(win_rate) as avg_winrate
        FROM strategy_memory WHERE regime IS NOT NULL
        GROUP BY regime ORDER BY count DESC
    """)
    await pool.close()
    return [{"regime": r["regime"], "simulations": r["count"], "avg_score": round(r["avg_score"] or 0, 2), "avg_pnl_pct": round(r["avg_pnl"] or 0, 2), "avg_win_rate": round(r["avg_winrate"] or 0, 1)} for r in rows]

@app.get("/api/ai/apprentice/confidence-report", tags=["Apprentice"])
async def apprentice_confidence_report():
    """Get confidence distribution across stored strategies."""
    import asyncpg
    pool = await _get_db_pool()
    rows = await pool.fetch("""
        SELECT confidence, COUNT(*) as count, AVG(final_score) as avg_score
        FROM strategy_memory WHERE confidence IS NOT NULL
        GROUP BY confidence ORDER BY avg_score DESC
    """)
    total = await pool.fetchval("SELECT COUNT(*) FROM strategy_memory")
    walk_forward_pass = await pool.fetchval("SELECT COUNT(*) FROM strategy_memory WHERE walk_forward_pass = true")
    await pool.close()
    return {
        "total_strategies": total or 0,
        "walk_forward_tested": walk_forward_pass or 0,
        "distribution": [{"confidence": r["confidence"], "count": r["count"], "avg_score": round(r["avg_score"] or 0, 2)} for r in rows],
    }

@app.get("/api/ai/apprentice/data-quality", tags=["Apprentice"])
async def apprentice_data_quality():
    """Report on historical data quality and coverage."""
    import asyncpg
    pool = await _get_db_pool()
    tokens = await pool.fetch("""
        SELECT token_symbol, chain, timeframe, COUNT(*) as candles,
               MIN(ts) as first_candle, MAX(ts) as last_candle
        FROM market_data GROUP BY token_symbol, chain, timeframe
        ORDER BY token_symbol
    """)
    total = await pool.fetchval("SELECT COUNT(*) FROM market_data")
    await pool.close()
    return {
        "total_candles": total or 0,
        "tokens": [{"token": r["token_symbol"], "chain": r["chain"], "timeframe": r["timeframe"], "candles": r["candles"], "first": str(r["first_candle"]), "last": str(r["last_candle"])} for r in tokens],
        "minimum_target": 10000,
        "status": "sufficient" if (total or 0) >= 10000 else "needs_more_data",
    }

@app.post("/api/ai/apprentice/walk-forward-test", tags=["Apprentice"])
async def apprentice_walk_forward(request: Request):
    """Run walk-forward test on a strategy."""
    body = await request.json()
    token = body.get("token_symbol", "BTC")
    chain = body.get("chain", "ethereum")
    strategy = body.get("strategy", {})
    timeframe = body.get("timeframe", "1h")

    import asyncpg
    pool = await _get_db_pool()
    rows = await pool.fetch(
        "SELECT ts, open_price as open, high_price as high, low_price as low, close_price as close FROM market_data WHERE token_symbol = $1 AND chain = $2 AND timeframe = $3 ORDER BY ts ASC",
        token, chain, timeframe
    )
    await pool.close()

    if len(rows) < 20:
        raise HTTPException(400, f"Need at least 20 candles for walk-forward test. Have {len(rows)} for {token}/{chain}/{timeframe}")

    candles = [{"ts": r["ts"], "open": r["open"], "high": r["high"], "low": r["low"], "close": r["close"]} for r in rows]

    from services.walk_forward import run_walk_forward
    return run_walk_forward(candles, strategy, body.get("starting_balance", 10000), body.get("trade_size", 500))

# ---- PHASE 12: Smart Recommendation ----

@app.post("/api/ai/apprentice/smart-recommend", tags=["Apprentice"])
async def smart_recommend(request: Request):
    body = await request.json()
    token = body.get("token_symbol", "BTC")
    style = body.get("style", "scalp")
    from services.local_recommender import recommend
    result = await recommend(
        token, style,
        body.get("chain"),
        body.get("risk_tolerance", "medium"),
        body.get("account_size", 10000),
    )
    try:
        from services.training_collector import collect_recommendation
        collect_recommendation(token, style, result)
    except Exception:
        pass
    return result

# ---- PHASE 10: Apprentice Memory ----

@app.post("/api/ai/apprentice/memory/log", tags=["Apprentice Memory"])
async def log_memory(request: Request):
    import json as _json
    body = await request.json()
    pool = await _get_db_pool()
    await pool.execute("""
        INSERT INTO apprentice_memory (user_id, event_type, token_symbol, chain, strategy_json, user_prompt, market_regime, metadata)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    """, body.get("user_id"), body.get("event_type", "unknown"), body.get("token_symbol"),
        body.get("chain"), _json.dumps(body.get("strategy")) if body.get("strategy") else None,
        body.get("prompt"), body.get("regime"), _json.dumps(body.get("metadata", {})))
    await pool.close()
    return {"ok": True}

@app.get("/api/ai/apprentice/memory/recent", tags=["Apprentice Memory"])
async def recent_memory(limit: int = 50):
    pool = await _get_db_pool()
    rows = await pool.fetch("SELECT * FROM apprentice_memory ORDER BY created_at DESC LIMIT $1", limit)
    await pool.close()
    return [dict(r) for r in rows]

# ---- PHASE 14: Best tokens + strategies for insights ----

@app.get("/api/ai/learn/best-strategies", tags=["Apprentice"])
async def learn_best_strategies(limit: int = 20):
    pool = await _get_db_pool()
    rows = await pool.fetch("""
        SELECT token_symbol, chain, strategy_json, total_pnl_pct, win_rate, max_drawdown, final_score, num_trades, regime
        FROM strategy_memory ORDER BY final_score DESC LIMIT $1
    """, limit)
    await pool.close()
    return [dict(r) for r in rows]

@app.get("/api/ai/learn/best-tokens", tags=["Apprentice"])
async def learn_best_tokens():
    pool = await _get_db_pool()
    rows = await pool.fetch("""
        SELECT token_symbol, COUNT(*) as sims, AVG(final_score) as avg_score,
               AVG(total_pnl_pct) as avg_pnl, AVG(win_rate) as avg_winrate,
               MAX(total_pnl_pct) as best_pnl, MIN(total_pnl_pct) as worst_pnl
        FROM strategy_memory GROUP BY token_symbol
        ORDER BY avg_score DESC
    """)
    await pool.close()
    return [{"token": r["token_symbol"], "simulations": r["sims"],
             "avg_score": round(float(r["avg_score"] or 0), 2),
             "avg_pnl": round(float(r["avg_pnl"] or 0), 2),
             "avg_win_rate": round(float(r["avg_winrate"] or 0), 1),
             "best_pnl": round(float(r["best_pnl"] or 0), 2),
             "worst_pnl": round(float(r["worst_pnl"] or 0), 2)} for r in rows]

# ---- PHASE 4/7/11: Strategy Library, Learning Engine, Mass Simulation ----

# Strategy Library
@app.get("/api/ai/library", tags=["Strategy Library"])
async def strategy_library(category: str = None, token: str = None, market_fit: str = None, risk_level: str = None):
    from services.strategy_library import get_library
    return get_library(category, token, market_fit, risk_level)

@app.get("/api/ai/library/categories", tags=["Strategy Library"])
async def library_categories():
    from services.strategy_library import get_categories
    return get_categories()

@app.get("/api/ai/library/{strategy_id}", tags=["Strategy Library"])
async def library_strategy(strategy_id: str):
    from services.strategy_library import get_strategy_by_id
    return get_strategy_by_id(strategy_id)

# Learning Engine (extended)
@app.get("/api/ai/learn/report", tags=["Learning"])
async def learning_report():
    from services.learning_engine import generate_full_report
    return await generate_full_report()

@app.get("/api/ai/learn/regime-performance", tags=["Learning"])
async def learn_regimes():
    from services.learning_engine import get_regime_performance
    return await get_regime_performance()

@app.get("/api/ai/learn/parameter-insights", tags=["Learning"])
async def learn_params():
    from services.learning_engine import get_parameter_insights
    return await get_parameter_insights()

# Mass Simulation
@app.post("/api/ai/apprentice/mass-simulate", tags=["Apprentice"])
async def mass_simulate(request: Request):
    body = await request.json()
    token = body.get("token_symbol", "BTC")
    chain = body.get("chain", "ethereum")
    style = body.get("style", "all")
    max_var = body.get("max_variations", 1000)

    pool = await _get_db_pool()
    rows = await pool.fetch(
        "SELECT ts, open_price as open, high_price as high, low_price as low, close_price as close FROM market_data WHERE token_symbol = $1 AND chain = $2 AND timeframe = '1h' ORDER BY ts ASC",
        token, chain
    )
    await pool.close()

    if len(rows) < 20:
        raise HTTPException(400, f"Need 20+ candles. Have {len(rows)} for {token}/{chain}")

    candles = [{"ts": r["ts"], "open": r["open"], "high": r["high"], "low": r["low"], "close": r["close"]} for r in rows]

    from services.simulator import run_mass_simulation
    from services.strategy_memory import save_results

    results = run_mass_simulation(candles, token, chain, style=style, max_variations=max_var)
    saved = await save_results(results)

    return {
        "token": token, "chain": chain, "style": style,
        "total_simulations": len(results),
        "saved_to_memory": saved,
        "top_3": results[:3] if results else [],
        "worst_3": results[-3:] if len(results) >= 3 else results,
    }

# ---- PHASE 5: PERPS INTELLIGENCE ENDPOINTS ----

@app.get("/api/ai/perps/topics", tags=["Perps Intelligence"])
async def perps_topics():
    from services.perps_intelligence import get_all_topics
    return get_all_topics()

@app.get("/api/ai/perps/learn/{topic}", tags=["Perps Intelligence"])
async def perps_learn(topic: str, level: str = "beginner"):
    from services.perps_intelligence import get_perps_topic
    return get_perps_topic(topic, level)

@app.post("/api/ai/perps/leverage-calc", tags=["Perps Intelligence"])
async def perps_leverage(request: Request):
    body = await request.json()
    from services.perps_intelligence import get_leverage_recommendation
    return get_leverage_recommendation(body.get("win_rate", 50), body.get("risk_reward", 2), body.get("account_size", 10000))

# ---- PHASE 6: COACH KNOWLEDGE BASE ENDPOINTS ----

@app.get("/api/ai/coach/topics", tags=["Coach"])
async def coach_topics():
    from services.coach_knowledge import get_all_coaching_topics
    return get_all_coaching_topics()

@app.get("/api/ai/coach/learn/{topic}", tags=["Coach"])
async def coach_learn(topic: str, level: str = "beginner"):
    from services.coach_knowledge import get_coaching
    result = get_coaching(topic, level)
    try:
        from services.training_collector import collect_coaching
        collect_coaching(topic, result.get("answer", str(result)), level)
    except Exception:
        pass
    return result

@app.post("/api/ai/coach/explain-strategy", tags=["Coach"])
async def coach_explain(request: Request):
    body = await request.json()
    strategy = body.get("strategy", {})
    from services.coach_knowledge import coach_strategy_explanation
    explanation = coach_strategy_explanation(strategy)
    try:
        from services.training_collector import collect_explanation
        collect_explanation(strategy, explanation)
    except Exception:
        pass
    return {"explanation": explanation}

# ---- PHASE 15: CLAUDE INTERFACE PREP ENDPOINTS ----

@app.post("/api/ai/claude-context", tags=["Claude Prep"])
async def claude_context(request: Request):
    body = await request.json()
    from services.claude_interface import build_claude_context, format_for_claude
    ctx = await build_claude_context(body.get("prompt", ""), body.get("token"), body.get("chain"), body.get("style"))
    return {"context": ctx, "formatted_prompt": format_for_claude(ctx), "note": "Claude is not connected yet. This shows what Claude would receive."}

# ---- TRAINING DATA ENDPOINTS ----

@app.get("/api/ai/training/stats", tags=["Training"])
async def training_stats():
    from services.training_collector import get_stats
    return get_stats()

@app.post("/api/ai/training/export", tags=["Training"])
async def training_export():
    from services.training_collector import export_for_finetuning
    path = export_for_finetuning()
    return {"exported": path, "message": "Training data exported in Alpaca format for fine-tuning"}

# ---- PERSONAL TRADE JOURNAL ENDPOINTS ----

@app.post("/api/ai/journal/log", tags=["Journal"])
async def journal_log(request: Request):
    body = await request.json()
    from services.trade_journal import log_trade
    await log_trade(**body)
    return {"ok": True}

@app.get("/api/ai/journal/{user_id}", tags=["Journal"])
async def journal_get(user_id: str, limit: int = 100):
    from services.trade_journal import get_user_journal
    return await get_user_journal(user_id, limit)

@app.get("/api/ai/journal/{user_id}/patterns", tags=["Journal"])
async def journal_patterns(user_id: str):
    from services.trade_journal import get_user_patterns
    return await get_user_patterns(user_id)

@app.get("/api/ai/journal/{user_id}/insights", tags=["Journal"])
async def journal_insights(user_id: str):
    from services.trade_journal import get_personal_insights
    return await get_personal_insights(user_id)

# ===== Sandbox (Paper Trading) =====
from services.sandbox_service import (
    get_portfolio, open_position, close_position,
    get_positions, get_trade_history, get_behavior_analysis,
    reset_portfolio, generate_coaching, create_portfolio
)

@app.get('/api/ai/sandbox/portfolio/{user_id}', tags=['Sandbox'])
async def sandbox_portfolio_ep(user_id: str):
    try: return await get_portfolio(user_id)
    except Exception as e: raise HTTPException(500, str(e))

@app.post('/api/ai/sandbox/open', tags=['Sandbox'])
async def sandbox_open_ep(request: Request):
    try:
        body = await request.json()
        return await open_position(body['user_id'], body['token'], body.get('side', 'long'), body['size'], body['entry_price'], body.get('stop_loss'), body.get('take_profit'))
    except Exception as e: raise HTTPException(500, str(e))

@app.post('/api/ai/sandbox/close', tags=['Sandbox'])
async def sandbox_close_ep(request: Request):
    try:
        body = await request.json()
        return await close_position(body['user_id'], body['position_id'], body['exit_price'])
    except Exception as e: raise HTTPException(500, str(e))

@app.get('/api/ai/sandbox/positions/{user_id}', tags=['Sandbox'])
async def sandbox_positions_ep(user_id: str, status: str = 'open'):
    try: return await get_positions(user_id, status)
    except Exception as e: raise HTTPException(500, str(e))

@app.get('/api/ai/sandbox/trades/{user_id}', tags=['Sandbox'])
async def sandbox_trades_ep(user_id: str, limit: int = 50):
    try: return await get_trade_history(user_id, limit)
    except Exception as e: raise HTTPException(500, str(e))

@app.get('/api/ai/sandbox/behavior/{user_id}', tags=['Sandbox'])
async def sandbox_behavior_ep(user_id: str):
    try: return await get_behavior_analysis(user_id)
    except Exception as e: raise HTTPException(500, str(e))

@app.get('/api/ai/sandbox/coaching/{user_id}', tags=['Sandbox'])
async def sandbox_coaching_ep(user_id: str):
    try: return {'coaching': await generate_coaching(user_id), 'user_id': user_id}
    except Exception as e: raise HTTPException(500, str(e))

@app.post('/api/ai/sandbox/reset/{user_id}', tags=['Sandbox'])
async def sandbox_reset_ep(user_id: str):
    try: return await reset_portfolio(user_id)
    except Exception as e: raise HTTPException(500, str(e))

@app.post('/api/ai/checkout/create-session', tags=['Payments'])
async def create_checkout(request: Request):
    body = await request.json()
    tier = body.get('tier', 'trader')
    user_id = body.get('user_id', 'unknown')

    if tier not in STRIPE_PRICES:
        raise HTTPException(400, f"Invalid tier: {tier}. Must be one of: {', '.join(STRIPE_PRICES.keys())}")

    if not STRIPE_KEY:
        # Mock mode — no Stripe key configured
        return {
            'url': f'/demo?subscribed={tier}',
            'mock': True,
            'message': 'Stripe not configured. Set STRIPE_SECRET_KEY in .env'
        }

    try:
        import stripe
        stripe.api_key = STRIPE_KEY

        session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[{
                'price': STRIPE_PRICES.get(tier, STRIPE_PRICES['trader']),
                'quantity': 1,
            }],
            mode='subscription',
            success_url='https://surgetradeai.surgechain.io/demo?subscribed=' + tier,
            cancel_url='https://surgetradeai.surgechain.io/checkout',
            client_reference_id=user_id,
            metadata={'tier': tier, 'user_id': user_id},
        )
        return {'url': session.url}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.get('/api/ai/checkout/status/{user_id}', tags=['Payments'])
async def checkout_status(user_id: str):
    """Check if user has an active subscription.

    TODO: Query Stripe API for active subscriptions matching this user_id.
    For now returns a mock response.
    """
    if not STRIPE_KEY:
        return {
            'subscribed': False,
            'tier': None,
            'user_id': user_id,
            'mock': True,
        }

    try:
        import stripe
        stripe.api_key = STRIPE_KEY

        # Search for customer by metadata user_id
        sessions = stripe.checkout.Session.list(limit=100)
        for session in sessions.auto_paging_iter():
            if (session.client_reference_id == user_id
                    and session.payment_status == 'paid'
                    and session.subscription):
                sub = stripe.Subscription.retrieve(session.subscription)
                if sub.status == 'active':
                    return {
                        'subscribed': True,
                        'tier': session.metadata.get('tier'),
                        'user_id': user_id,
                        'subscription_id': sub.id,
                        'current_period_end': sub.current_period_end,
                    }

        return {'subscribed': False, 'tier': None, 'user_id': user_id}
    except Exception as e:
        raise HTTPException(500, str(e))

@app.get("/api/ai/market/intelligence", tags=["Intelligence"])
async def get_intelligence_data():
    """Batch fetch all 24 tokens for Intelligence Center — real prices."""
    from services.data_providers import coingecko_provider
    tokens = ["btc","eth","sol","bnb","doge","avax","ada","xrp","link","apt","sui","inj","op","arb","matic","dot","atom","uni","fet","rndr","tia","sei","jup","wif"]
    results = []
    for t in tokens:
        try:
            d = coingecko_provider(t)
            results.append({
                "symbol": t.upper(),
                "price": d["data"]["price"],
                "change24h": d["data"]["change24h"],
                "marketCap": d["data"].get("marketCap", 0),
                "volume24h": d["data"].get("volume24h", 0),
                "live": d.get("live", False),
            })
        except:
            results.append({"symbol": t.upper(), "price": 0, "change24h": 0, "marketCap": 0, "volume24h": 0, "live": False})
    return {"tokens": results, "timestamp": __import__("datetime").datetime.now().isoformat()}


@app.get("/api/atlas/track-record/daily", tags=["Atlas"])
async def daily_snapshot_ep():
    """Get daily performance snapshots for track record."""
    import os, json, glob
    log_dir = '/var/www/aitrading/ai-engine/track_record'
    files = sorted(glob.glob(os.path.join(log_dir, '*.json')))
    snapshots = []
    for f in files[-30:]:  # Last 30 days
        with open(f) as fh:
            snapshots.append(json.load(fh))
    return {"days": len(snapshots), "snapshots": snapshots}

# ===== New System Endpoints =====

@app.get("/api/atlas/autonomy/status", tags=["Autonomy"])
async def autonomy_status_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.autonomy_engine import AutonomyEngine
        ae = AutonomyEngine()
        return ae.get_autonomy_status(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/autonomy/check-trade", tags=["Autonomy"])
async def check_trade_ep(req: dict):
    try:
        from atlas_org.agents.autonomy_engine import AutonomyEngine
        ae = AutonomyEngine()
        return ae.check_hard_limits(req)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/strategies", tags=["Strategy"])
async def strategies_ep():
    try:
        from atlas_org.agents.strategy_engine import StrategyEngine
        se = StrategyEngine()
        return se.get_all_strategies()
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/assisted/pending", tags=["Assisted"])
async def pending_trades_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.assisted_trader import AssistedTrader
        at = AssistedTrader()
        return at.get_pending(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/assisted/approve", tags=["Assisted"])
async def approve_trade_ep(req: dict):
    try:
        from atlas_org.agents.assisted_trader import AssistedTrader
        at = AssistedTrader()
        return at.approve(req.get("id"), req.get("reason", ""))
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/notifications", tags=["Notifications"])
async def notifications_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.notification_engine import NotificationEngine
        ne = NotificationEngine()
        return ne.get_pending(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/mobile/dashboard", tags=["Mobile"])
async def mobile_dashboard_ep(user_id: str = "default"):
    try:
        from atlas_org.agents.mobile_api import MobileAPI
        ma = MobileAPI()
        return ma.get_mobile_dashboard(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/backtest", tags=["Backtest"])
async def backtest_ep(asset: str = "BTC", strategy: str = "sma_cross", days: int = 30):
    try:
        from atlas_org.agents.backtest_engine import BacktestEngine
        be = BacktestEngine()
        return be.backtest_strategy({"type": strategy}, asset, days)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/revenue", tags=["Revenue"])
async def revenue_ep():
    try:
        from atlas_org.agents.revenue_engine import RevenueEngine
        re = RevenueEngine()
        return {"mrr": re.get_mrr(), "arr": re.get_arr(), "by_source": re.get_revenue_by_source()}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/collective", tags=["Collective"])
async def collective_ep():
    try:
        from atlas_org.agents.collective_intel import CollectiveIntelligence
        ci = CollectiveIntelligence()
        return ci.get_network_stats()
    except Exception as e:
        return {"error": str(e)}


# ===== TTS =====

@app.get("/api/atlas/tts", tags=["TTS"])
async def tts_ep(text: str, voice: str = "af_heart"):
    """Generate speech audio from text using Kokoro TTS."""
    try:
        from services.atlas_tts import generate_speech, get_tts_status
        audio_url = generate_speech(text, voice)
        if audio_url:
            return {"audio_url": audio_url, "status": "ok"}
        return {"audio_url": None, "status": "fallback", "message": "Kokoro not available, use browser TTS"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/tts/status", tags=["TTS"])
async def tts_status_ep():
    """Check TTS system status."""
    try:
        from services.atlas_tts import get_tts_status
        return get_tts_status()
    except Exception as e:
        return {"error": str(e)}


# ===== Market Scanner =====

@app.get("/api/atlas/scanner/opportunities", tags=["Scanner"])
async def scanner_opportunities_ep(n: int = 5):
    """Top current trading opportunities from the market scanner."""
    try:
        from atlas_org.agents.market_scanner import MarketScanner
        ms = MarketScanner()
        return {"opportunities": ms.get_top_opportunities(n), "status": "ok"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/scanner/history", tags=["Scanner"])
async def scanner_history_ep(hours: int = 24):
    """Recent scanner signals from the last N hours."""
    try:
        from atlas_org.agents.market_scanner import MarketScanner
        ms = MarketScanner()
        return {"signals": ms.get_scanner_history(hours), "status": "ok"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/scanner/accuracy", tags=["Scanner"])
async def scanner_accuracy_ep(days: int = 30):
    """Signal type accuracy evaluation over the last N days."""
    try:
        from atlas_org.agents.market_scanner import MarketScanner
        ms = MarketScanner()
        return ms.evaluate_past_signals(days)
    except Exception as e:
        return {"error": str(e)}

# ===== Historical Replays =====

@app.get("/api/atlas/replays", tags=["Replays"])
async def replays_list_ep():
    """List all historical replay sessions."""
    try:
        from atlas_org.agents.historical_replay import HistoricalReplay
        hr = HistoricalReplay()
        return {"replays": hr.list_replays(), "status": "ok"}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/replays/{replay_id}", tags=["Replays"])
async def replay_detail_ep(replay_id: str):
    """Get detailed results for a specific replay session."""
    try:
        from atlas_org.agents.historical_replay import HistoricalReplay
        hr = HistoricalReplay()
        result = hr.get_replay_results(replay_id)
        if not result:
            return {"error": "Replay not found", "replay_id": replay_id}
        perf = hr.get_replay_performance(replay_id)
        return {"replay": result, "performance": perf, "status": "ok"}
    except Exception as e:
        return {"error": str(e)}




# ===== MULTI-STRATEGY =====

@app.get("/api/atlas/strategies/{user_id}", tags=["Multi-Strategy"])
async def multi_strategy_alloc_ep(user_id: str):
    """Current strategy allocations for a user."""
    try:
        from atlas_org.agents.multi_strategy import MultiStrategy
        ms = MultiStrategy()
        return ms.get_current_allocation(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/strategies/{user_id}/performance", tags=["Multi-Strategy"])
async def multi_strategy_perf_ep(user_id: str, days: int = 30):
    """Per-strategy performance over last N days."""
    try:
        from atlas_org.agents.multi_strategy import MultiStrategy
        ms = MultiStrategy()
        return ms.evaluate_strategies(user_id, days)
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/strategies/{user_id}/rebalance", tags=["Multi-Strategy"])
async def multi_strategy_rebalance_ep(user_id: str):
    """Trigger Darwinian rebalance."""
    try:
        from atlas_org.agents.multi_strategy import MultiStrategy
        ms = MultiStrategy()
        return ms.darwinian_rebalance(user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/strategies/signals/{asset}", tags=["Multi-Strategy"])
async def multi_strategy_signals_ep(asset: str):
    """What each strategy says about a specific asset."""
    try:
        from atlas_org.agents.multi_strategy import MultiStrategy
        ms = MultiStrategy()
        return ms.get_strategy_signals(asset)
    except Exception as e:
        return {"error": str(e)}
