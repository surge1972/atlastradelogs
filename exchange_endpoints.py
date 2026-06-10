
# ===== Exchange Testnet Connector Endpoints =====

@app.get("/api/atlas/exchange/balance", tags=["Exchange"])
async def exchange_balance_ep(exchange: str = "simulated", user_id: str = "default"):
    """Get balance from testnet exchange or simulated mode."""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        return el.get_balance(exchange, user_id)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/exchange/orderbook/{asset}", tags=["Exchange"])
async def exchange_orderbook_ep(asset: str, exchange: str = "simulated", depth: int = 10):
    """Get live order book for an asset."""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        return el.get_orderbook(exchange, asset, depth)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/exchange/ticker/{asset}", tags=["Exchange"])
async def exchange_ticker_ep(asset: str, exchange: str = "simulated"):
    """Get current ticker for an asset."""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        return el.get_ticker(exchange, asset)
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/exchange/order", tags=["Exchange"])
async def exchange_place_order_ep(req: dict):
    """Place order on testnet or simulated exchange.
    Body: {exchange, asset, side, amount, type, price, user_id}"""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        return el.place_order(
            exchange=req.get("exchange", "simulated"),
            asset=req.get("asset", "BTC/USDT"),
            side=req.get("side", "buy"),
            amount=float(req.get("amount", 0)),
            order_type=req.get("type", req.get("order_type", "market")),
            price=req.get("price"),
            user_id=req.get("user_id", "default"),
        )
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/atlas/exchange/orders", tags=["Exchange"])
async def exchange_orders_ep(exchange: str = None, user_id: str = "default", limit: int = 50):
    """List orders from exchange."""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        return el.get_orders(exchange, user_id, limit)
    except Exception as e:
        return {"error": str(e)}

@app.delete("/api/atlas/exchange/order/{order_id}", tags=["Exchange"])
async def exchange_cancel_order_ep(order_id: str, exchange: str = "simulated", asset: str = None, user_id: str = "default"):
    """Cancel an order."""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        return el.cancel_order(exchange, order_id, asset, user_id)
    except Exception as e:
        return {"error": str(e)}

@app.post("/api/atlas/exchange/execute", tags=["Exchange"])
async def exchange_execute_trade_ep(req: dict):
    """Execute Atlas trade proposal.
    Body: {user_id, proposal: {exchange, asset, side, amount, order_type, price, reason, confidence, atlas_score}}"""
    try:
        from atlas_org.agents.exchange_live import ExchangeLive
        el = ExchangeLive()
        user_id = req.get("user_id", "default")
        proposal = req.get("proposal", req)
        return el.execute_atlas_trade(user_id, proposal)
    except Exception as e:
        return {"error": str(e)}
