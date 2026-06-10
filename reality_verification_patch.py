"""
Patch for reality_verification.py — adds price/direction verification methods
and run_reality_checks for cron processing.
"""

# These methods will be added to the existing RealityVerification class.
# The patch script will append them.

PATCH_CODE = '''
    # ------------------------------------------------------------------
    # Price & Direction Prediction Verification (Observer V2 integration)
    # ------------------------------------------------------------------

    def verify_price_prediction(
        self,
        asset: str,
        predicted_price: float,
        timeframe_hours: int = 24,
        prediction_id: str = None,
    ) -> dict:
        """
        Schedule a price prediction for verification.
        After timeframe_hours, run_reality_checks will compare to actual price.
        """
        c = self._connect()
        now = datetime.now(timezone.utc)
        check_after = (now + timedelta(hours=timeframe_hours)).isoformat()
        pred_id = prediction_id or f"price_{asset}_{int(now.timestamp())}"

        cur = c.execute(
            """INSERT INTO verification_log
               (record_type, record_id, verified, discrepancy, verified_at)
               VALUES (?, ?, 0, ?, ?)""",
            ("price_prediction", pred_id,
             json.dumps({
                 "asset": asset,
                 "predicted_price": predicted_price,
                 "timeframe_hours": timeframe_hours,
                 "check_after": check_after,
                 "status": "pending",
             }),
             now.isoformat()),
        )
        c.commit()

        # Also schedule in ObserverV2 if available
        try:
            from atlas_org.agents.observer_v2 import ObserverV2
            obs = ObserverV2()
            obs.schedule_reality_check(
                prediction_id=pred_id,
                asset=asset,
                metric_type="price",
                predicted_value=predicted_price,
                confidence=0.5,
                check_after_hours=timeframe_hours,
            )
            obs.close()
        except Exception as e:
            log.warning("Could not schedule in ObserverV2: %s", e)

        return {
            "prediction_id": pred_id,
            "asset": asset,
            "predicted_price": predicted_price,
            "check_after": check_after,
            "status": "scheduled",
        }

    def verify_direction_prediction(
        self,
        asset: str,
        predicted_direction: str,
        timeframe_hours: int = 24,
        confidence: float = 0.5,
        prediction_id: str = None,
    ) -> dict:
        """
        Schedule a direction prediction for verification.
        predicted_direction: 'bullish' or 'bearish'
        After timeframe_hours, compare direction to actual price movement.
        """
        c = self._connect()
        now = datetime.now(timezone.utc)
        check_after = (now + timedelta(hours=timeframe_hours)).isoformat()
        pred_id = prediction_id or f"dir_{asset}_{int(now.timestamp())}"

        # Record current price as baseline
        current_price = 0
        try:
            from atlas_org.agents.live_market_data import LiveMarketData
            md = LiveMarketData()
            price_data = md.get_price(asset)
            current_price = price_data.get("price", 0) if price_data else 0
        except Exception:
            pass

        cur = c.execute(
            """INSERT INTO verification_log
               (record_type, record_id, verified, discrepancy, verified_at)
               VALUES (?, ?, 0, ?, ?)""",
            ("direction_prediction", pred_id,
             json.dumps({
                 "asset": asset,
                 "predicted_direction": predicted_direction,
                 "baseline_price": current_price,
                 "confidence": confidence,
                 "timeframe_hours": timeframe_hours,
                 "check_after": check_after,
                 "status": "pending",
             }),
             now.isoformat()),
        )
        c.commit()

        # Also schedule in ObserverV2
        try:
            from atlas_org.agents.observer_v2 import ObserverV2
            obs = ObserverV2()
            obs.schedule_reality_check(
                prediction_id=pred_id,
                asset=asset,
                metric_type="direction",
                predicted_value=current_price,
                predicted_direction=predicted_direction,
                confidence=confidence,
                check_after_hours=timeframe_hours,
            )
            obs.close()
        except Exception as e:
            log.warning("Could not schedule in ObserverV2: %s", e)

        return {
            "prediction_id": pred_id,
            "asset": asset,
            "predicted_direction": predicted_direction,
            "baseline_price": current_price,
            "confidence": confidence,
            "check_after": check_after,
            "status": "scheduled",
        }

    def run_reality_checks(self) -> dict:
        """
        Process all pending reality checks whose timeframe has elapsed.
        Called by cron every hour.
        Returns summary of processed checks.
        """
        results = {"processed": 0, "price_checks": 0, "direction_checks": 0, "errors": []}

        # Process via ObserverV2 pending checks
        try:
            from atlas_org.agents.observer_v2 import ObserverV2
            obs = ObserverV2()
            pending = obs.get_pending_checks()

            for check in pending:
                try:
                    asset = check["asset"]
                    metric_type = check["metric_type"]

                    # Get current price
                    current_price = 0
                    try:
                        from atlas_org.agents.live_market_data import LiveMarketData
                        md = LiveMarketData()
                        price_data = md.get_price(asset)
                        current_price = price_data.get("price", 0) if price_data else 0
                    except Exception:
                        pass

                    if current_price <= 0:
                        results["errors"].append(f"No price data for {asset}")
                        continue

                    if metric_type == "price":
                        obs.resolve_pending_check(check["id"], current_price)
                        results["price_checks"] += 1
                    elif metric_type == "direction":
                        # For direction: compare baseline to current
                        baseline = check["predicted_value"]
                        direction = check.get("predicted_direction", "bullish")
                        actual_direction = "bullish" if current_price > baseline else "bearish"
                        was_correct = (direction == actual_direction)
                        # Record with error_pct = 0 if correct, 100 if wrong
                        obs.record_reality_check(
                            prediction_id=check["prediction_id"],
                            predicted=0 if was_correct else 100,
                            actual=0,
                            asset=asset,
                            metric_type="direction",
                        )
                        # Mark resolved
                        obs.db.execute(
                            "UPDATE pending_reality_checks SET status = 'resolved' WHERE id = ?",
                            (check["id"],),
                        )
                        obs.db.commit()
                        results["direction_checks"] += 1

                    results["processed"] += 1
                except Exception as e:
                    results["errors"].append(f"Check {check.get('id')}: {e}")

            obs.close()
        except Exception as e:
            results["errors"].append(f"ObserverV2 error: {e}")

        return results
'''

import json
from datetime import timedelta
