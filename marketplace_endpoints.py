
# ── Strategy Marketplace ─────────────────────────────────────────────────

@app.get("/api/atlas/marketplace", tags=["Strategy Marketplace"])
async def marketplace_list(sort_by: str = "downloads", strategy_type: str = None, limit: int = 50):
    """Browse the strategy marketplace."""
    try:
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return {"strategies": sm.list_strategies(sort_by=sort_by, strategy_type=strategy_type, limit=limit)}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/marketplace/leaderboard", tags=["Strategy Marketplace"])
async def marketplace_leaderboard(n: int = 10):
    """Top strategies by Sharpe ratio."""
    try:
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return {"leaderboard": sm.get_top_strategies(n=n)}
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/marketplace/{strategy_id}", tags=["Strategy Marketplace"])
async def marketplace_detail(strategy_id: int):
    """Get full strategy details including reviews."""
    try:
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return sm.get_strategy(strategy_id)
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/marketplace", tags=["Strategy Marketplace"])
async def marketplace_publish(request: Request):
    """Publish a strategy to the marketplace."""
    try:
        body = await request.json()
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return sm.publish_strategy(
            user_id=body.get("user_id", "anonymous"),
            name=body["name"],
            description=body.get("description", ""),
            strategy_type=body.get("strategy_type", "trend_following"),
            config=body.get("config", {}),
        )
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/marketplace/{strategy_id}/download", tags=["Strategy Marketplace"])
async def marketplace_download(strategy_id: int, request: Request):
    """Download/install a strategy."""
    try:
        body = await request.json()
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return sm.download_strategy(strategy_id, user_id=body.get("user_id", "anonymous"))
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/marketplace/{strategy_id}/review", tags=["Strategy Marketplace"])
async def marketplace_review(strategy_id: int, request: Request):
    """Submit a review for a strategy."""
    try:
        body = await request.json()
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return sm.review_strategy(
            strategy_id=strategy_id,
            user_id=body.get("user_id", "anonymous"),
            rating=body["rating"],
            comment=body.get("comment", ""),
        )
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/marketplace/{strategy_id}/verify", tags=["Strategy Marketplace"])
async def marketplace_verify(strategy_id: int):
    """Run backtest verification on a strategy."""
    try:
        from atlas_org.agents.strategy_marketplace import StrategyMarketplace
        sm = StrategyMarketplace()
        return sm.verify_strategy(strategy_id)
    except Exception as e:
        return {"error": str(e)}
