#!/usr/bin/env python3
"""Patch self_reflection.py to add reflect_on_recent method."""

path = "/var/www/aitrading/ai-engine/atlas_org/agents/self_reflection.py"

with open(path, "r") as f:
    lines = f.readlines()

# Find "def demo():" line
demo_idx = None
for i, line in enumerate(lines):
    if line.strip().startswith("def demo():"):
        demo_idx = i
        break

if demo_idx is None:
    print("ERROR: Could not find demo() function")
    exit(1)

new_method = '''
    def reflect_on_recent(self, n=10):
        """Bulk reflect on last N trades from learning_predictions table.
        Identifies patterns like consecutive losses in a regime or
        asset-specific accuracy trends."""
        c = self._connect()

        rows = c.execute(
            """SELECT * FROM learning_predictions
               WHERE status = 'resolved'
               ORDER BY predicted_at DESC
               LIMIT ?""",
            (n,),
        ).fetchall()

        if not rows:
            return {"message": "No resolved predictions to reflect on"}

        reflections = []
        regime_losses = {}
        asset_results = {}
        streak = 0
        max_loss_streak = 0

        for r in rows:
            asset = r["asset"]
            direction = r["direction"]
            confidence = r["confidence"]
            was_correct = bool(r["was_correct"])
            actual_pct = r["actual_outcome_pct"] or 0
            regime = r["regime_at_prediction"] if "regime_at_prediction" in r.keys() else "unknown"
            if not regime:
                regime = "unknown"

            if not was_correct:
                streak += 1
                max_loss_streak = max(max_loss_streak, streak)
            else:
                streak = 0

            if regime not in regime_losses:
                regime_losses[regime] = {"wins": 0, "losses": 0}
            if was_correct:
                regime_losses[regime]["wins"] += 1
            else:
                regime_losses[regime]["losses"] += 1

            if asset not in asset_results:
                asset_results[asset] = {"wins": 0, "losses": 0, "total_conf": 0, "count": 0}
            if was_correct:
                asset_results[asset]["wins"] += 1
            else:
                asset_results[asset]["losses"] += 1
            asset_results[asset]["total_conf"] += confidence
            asset_results[asset]["count"] += 1

            trade_data = {
                "asset": asset, "direction": direction,
                "entry_price": 0, "exit_price": 0,
                "pnl_pct": actual_pct, "confidence": confidence,
            }
            ref = self.reflect_on_trade(trade_data)
            reflections.append({
                "prediction_id": r["id"], "asset": asset,
                "direction": direction, "pnl_pct": actual_pct,
                "was_correct": was_correct, "regime": regime,
                "lesson": ref.lesson,
            })

        patterns = []
        if max_loss_streak >= 3:
            patterns.append(
                "%d losing trades in a row detected. Consider pausing or reducing size."
                % max_loss_streak
            )

        for regime, stats in regime_losses.items():
            total = stats["wins"] + stats["losses"]
            if total >= 3:
                win_rate = stats["wins"] / total * 100
                if win_rate < 40:
                    patterns.append(
                        "%d losing trades during %s markets (%.0f%% win rate)."
                        % (stats["losses"], regime, win_rate)
                    )
                elif win_rate > 75:
                    patterns.append(
                        "Strong in %s regime: %.0f%% win rate across %d trades."
                        % (regime, win_rate, total)
                    )

        for asset, stats in asset_results.items():
            total = stats["count"]
            if total >= 3:
                win_rate = stats["wins"] / total * 100
                avg_conf = stats["total_conf"] / total
                if win_rate > 70:
                    patterns.append(
                        "%s works %.0f%% of the time (avg conf %.0f%%)."
                        % (asset, win_rate, avg_conf)
                    )
                elif win_rate < 35:
                    patterns.append(
                        "%s only %.0f%% win rate. Consider dropping."
                        % (asset, win_rate)
                    )

        return {
            "reflections": reflections,
            "patterns": patterns,
            "total_analyzed": len(rows),
            "max_loss_streak": max_loss_streak,
        }


'''

# Insert before demo()
lines.insert(demo_idx, new_method)

with open(path, "w") as f:
    f.writelines(lines)

print("OK: reflect_on_recent added to self_reflection.py")
