
# ===== TRADER PROFILER =====

# Shared profiler instance
_profiler_instance = None
def _get_profiler():
    global _profiler_instance
    if _profiler_instance is None:
        from atlas_org.agents.trader_profiler import TraderProfiler
        _profiler_instance = TraderProfiler("/var/www/aitrading/ai-engine/atlas_org/db/atlas.db")
    return _profiler_instance

class ProfilerQuestionnaireRequest(BaseModel):
    user_id: str
    trading_style: str = "swing"
    frequency: str = "daily"
    preferred_coins: list = []
    goals: str = ""
    capital_range: str = ""
    experience_years: int = 0
    biggest_weakness: str = ""

class ProfilerExchangeRequest(BaseModel):
    user_id: str
    exchange_name: str
    api_key: str
    secret: str
    password: Optional[str] = None

class ProfilerWalletRequest(BaseModel):
    user_id: str
    wallet_address: str
    chain: str

class ProfilerAnalyzeRequest(BaseModel):
    user_id: str
    import_id: Optional[str] = None
    months: int = 6

@app.post("/api/atlas/profiler/questionnaire", tags=["Profiler"])
async def profiler_questionnaire(req: ProfilerQuestionnaireRequest):
    """Save onboarding questionnaire and create user profile."""
    try:
        tp = _get_profiler()
        answers = {
            "trading_style": req.trading_style,
            "frequency": req.frequency,
            "preferred_coins": req.preferred_coins,
            "goals": req.goals,
            "capital_range": req.capital_range,
            "experience_years": req.experience_years,
            "biggest_weakness": req.biggest_weakness,
        }
        result = tp.save_questionnaire(req.user_id, answers)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/atlas/profiler/connect/exchange", tags=["Profiler"])
async def profiler_connect_exchange(req: ProfilerExchangeRequest):
    """Connect to exchange for trade history import."""
    try:
        tp = _get_profiler()
        result = tp.connect_exchange(
            req.user_id, req.exchange_name, req.api_key, req.secret, req.password
        )
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/atlas/profiler/connect/wallet", tags=["Profiler"])
async def profiler_connect_wallet(req: ProfilerWalletRequest):
    """Connect wallet for on-chain trade history import."""
    try:
        tp = _get_profiler()
        result = tp.connect_wallet(req.user_id, req.wallet_address, req.chain)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/atlas/profiler/analyze", tags=["Profiler"])
async def profiler_analyze(req: ProfilerAnalyzeRequest):
    """Run analysis in background. If import_id provided, fetches history first."""
    import threading
    try:
        tp = _get_profiler()

        def _run_bg():
            try:
                # If import_id given, fetch history first
                if req.import_id:
                    # Determine source type
                    conn = tp._get_db()
                    try:
                        row = conn.execute(
                            "SELECT source_type FROM profiler_imports WHERE id=?",
                            (req.import_id,)
                        ).fetchone()
                    finally:
                        conn.close()

                    if row:
                        if row["source_type"] == "exchange":
                            tp.fetch_exchange_history(req.user_id, req.import_id, req.months)
                        else:
                            tp.fetch_wallet_history(req.user_id, req.import_id, req.months)

                tp.run_analysis(req.user_id)
            except Exception as e:
                log.error("Profiler background analysis failed: %s", e)

        thread = threading.Thread(target=_run_bg, daemon=True)
        thread.start()

        return {"status": "analyzing", "user_id": req.user_id, "message": "Analysis started in background. Poll /status for progress."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/atlas/profiler/status", tags=["Profiler"])
async def profiler_status(user_id: str):
    """Get import status and progress."""
    try:
        tp = _get_profiler()
        result = tp.get_import_status(user_id)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/atlas/profiler/result", tags=["Profiler"])
async def profiler_result(user_id: str):
    """Get full trader profile result."""
    try:
        tp = _get_profiler()
        result = tp.get_profile_result(user_id)
        if not result:
            return {"status": "not_ready", "message": "Profile not computed yet. Run /analyze first."}
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/atlas/profiler/autopilot-params", tags=["Profiler"])
async def profiler_autopilot_params(user_id: str):
    """Get suggested autopilot params from profile."""
    try:
        tp = _get_profiler()
        result = tp.get_profile_result(user_id)
        if not result:
            return {"status": "not_ready", "message": "Profile not computed yet."}
        autopilot = result.get("suggested_autopilot", {})
        return {"user_id": user_id, "params": autopilot}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
