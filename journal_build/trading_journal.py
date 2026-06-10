"""
Trading Journal & Audit Trail
==============================
Records every trade decision with full context: what Atlas proposed,
what departments voted, what the user decided, what happened.

Uses the existing atlas.db (SQLite) for persistence.
"""

import json
import logging
import sqlite3
import uuid
from datetime import datetime, timezone, timedelta
from typing import Dict, List, Optional

logger = logging.getLogger("atlas.trading_journal")

DB_PATH = "/var/www/aitrading/ai-engine/atlas_org/db/atlas.db"

JOURNAL_SCHEMA = """
CREATE TABLE IF NOT EXISTS trading_journal (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'default',
    trade_id TEXT,
    timestamp TEXT NOT NULL,
    asset TEXT NOT NULL,
    direction TEXT NOT NULL,
    entry_price REAL,
    exit_price REAL,
    pnl_usd REAL DEFAULT 0.0,
    pnl_pct REAL DEFAULT 0.0,
    atlas_score INTEGER,
    department_votes TEXT,
    regime_at_entry TEXT,
    regime_at_exit TEXT,
    user_action TEXT DEFAULT 'approved',
    hold_duration_hours REAL,
    notes TEXT,
    lessons_learned TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_trail (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    event_type TEXT NOT NULL,
    user_id TEXT NOT NULL DEFAULT 'default',
    action TEXT NOT NULL,
    details TEXT,
    source_system TEXT,
    decision_path TEXT,
    risk_check_passed INTEGER DEFAULT 1,
    governance_veto INTEGER DEFAULT 0,
    replay_id TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS trust_timeline (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'default',
    timestamp TEXT NOT NULL,
    autonomy_level INTEGER DEFAULT 0,
    trades_completed INTEGER DEFAULT 0,
    win_rate REAL DEFAULT 0.0,
    sharpe_ratio REAL DEFAULT 0.0,
    max_drawdown REAL DEFAULT 0.0,
    level_change_reason TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tj_user ON trading_journal(user_id);
CREATE INDEX IF NOT EXISTS idx_tj_ts ON trading_journal(timestamp);
CREATE INDEX IF NOT EXISTS idx_tj_asset ON trading_journal(asset);
CREATE INDEX IF NOT EXISTS idx_at_user ON audit_trail(user_id);
CREATE INDEX IF NOT EXISTS idx_at_ts ON audit_trail(timestamp);
CREATE INDEX IF NOT EXISTS idx_at_event ON audit_trail(event_type);
CREATE INDEX IF NOT EXISTS idx_tt_user ON trust_timeline(user_id);
"""


def _gen_id() -> str:
    return uuid.uuid4().hex[:12]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class TradingJournal:
    """Unified trading journal, audit trail, and trust timeline."""

    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self._ensure_schema()

    def _get_db(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=10)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    def _ensure_schema(self):
        conn = self._get_db()
        try:
            conn.executescript(JOURNAL_SCHEMA)
            conn.commit()
            logger.info("Trading journal schema ready")
        except Exception as e:
            logger.warning("Schema init warning: %s", e)
        finally:
            conn.close()

    # ── Trade Recording ──

    def record_trade(self, trade_data: dict) -> str:
        """
        Record a complete trade lifecycle entry.

        trade_data keys:
            user_id, trade_id, asset, direction, entry_price, exit_price,
            pnl_usd, pnl_pct, atlas_score, department_votes (dict),
            regime_at_entry, regime_at_exit, user_action,
            hold_duration_hours, notes, lessons_learned
        """
        journal_id = _gen_id()
        now = _now()

        conn = self._get_db()
        try:
            conn.execute(
                """INSERT INTO trading_journal
                   (id, user_id, trade_id, timestamp, asset, direction,
                    entry_price, exit_price, pnl_usd, pnl_pct,
                    atlas_score, department_votes, regime_at_entry,
                    regime_at_exit, user_action, hold_duration_hours,
                    notes, lessons_learned)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    journal_id,
                    trade_data.get("user_id", "default"),
                    trade_data.get("trade_id"),
                    now,
                    trade_data.get("asset", "UNKNOWN"),
                    trade_data.get("direction", "long"),
                    trade_data.get("entry_price"),
                    trade_data.get("exit_price"),
                    trade_data.get("pnl_usd", 0.0),
                    trade_data.get("pnl_pct", 0.0),
                    trade_data.get("atlas_score"),
                    json.dumps(trade_data.get("department_votes", {})),
                    trade_data.get("regime_at_entry"),
                    trade_data.get("regime_at_exit"),
                    trade_data.get("user_action", "approved"),
                    trade_data.get("hold_duration_hours"),
                    trade_data.get("notes"),
                    trade_data.get("lessons_learned"),
                ),
            )
            conn.commit()
            logger.info(
                "Recorded trade %s: %s %s %s P&L=$%.2f",
                journal_id,
                trade_data.get("direction"),
                trade_data.get("asset"),
                trade_data.get("user_action"),
                trade_data.get("pnl_usd", 0),
            )

            # Also record in audit trail
            self.record_decision({
                "event_type": "trade_recorded",
                "user_id": trade_data.get("user_id", "default"),
                "action": "%s %s" % (
                    trade_data.get("direction", ""),
                    trade_data.get("asset", ""),
                ),
                "details": {
                    "journal_id": journal_id,
                    "atlas_score": trade_data.get("atlas_score"),
                    "pnl_usd": trade_data.get("pnl_usd", 0),
                    "user_action": trade_data.get("user_action"),
                },
                "source_system": trade_data.get("source_system", "paper_trading"),
                "decision_path": trade_data.get("decision_path", []),
                "risk_check_passed": trade_data.get("risk_check_passed", True),
                "governance_veto": trade_data.get("governance_veto", False),
            })

            return journal_id
        finally:
            conn.close()

    # ── Decision / Audit Recording ──

    def record_decision(self, decision_data: dict) -> str:
        """
        Record any Atlas decision in the audit trail.

        decision_data keys:
            event_type, user_id, action, details (dict),
            source_system, decision_path (list), risk_check_passed,
            governance_veto, replay_id
        """
        audit_id = _gen_id()
        now = _now()

        conn = self._get_db()
        try:
            conn.execute(
                """INSERT INTO audit_trail
                   (id, timestamp, event_type, user_id, action, details,
                    source_system, decision_path, risk_check_passed,
                    governance_veto, replay_id)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    audit_id,
                    now,
                    decision_data.get("event_type", "unknown"),
                    decision_data.get("user_id", "default"),
                    decision_data.get("action", ""),
                    json.dumps(decision_data.get("details", {})),
                    decision_data.get("source_system", "atlas"),
                    json.dumps(decision_data.get("decision_path", [])),
                    1 if decision_data.get("risk_check_passed", True) else 0,
                    1 if decision_data.get("governance_veto", False) else 0,
                    decision_data.get("replay_id"),
                ),
            )
            conn.commit()
            return audit_id
        finally:
            conn.close()

    # ── Query Methods ──

    def get_trade_history(self, user_id: str, days: int = 30) -> dict:
        """Get recent trades with summary stats."""
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        conn = self._get_db()
        try:
            rows = conn.execute(
                """SELECT * FROM trading_journal
                   WHERE user_id = ? AND timestamp >= ?
                   ORDER BY timestamp DESC""",
                (user_id, cutoff),
            ).fetchall()

            trades = []
            for r in rows:
                trade = dict(r)
                if trade.get("department_votes"):
                    try:
                        trade["department_votes"] = json.loads(
                            trade["department_votes"]
                        )
                    except (json.JSONDecodeError, TypeError):
                        pass
                trades.append(trade)

            total_pnl = sum(t.get("pnl_usd", 0) or 0 for t in trades)
            wins = sum(1 for t in trades if (t.get("pnl_usd") or 0) > 0)
            losses = sum(
                1 for t in trades
                if (t.get("pnl_usd") or 0) <= 0 and t.get("exit_price")
            )

            return {
                "user_id": user_id,
                "days": days,
                "total_trades": len(trades),
                "wins": wins,
                "losses": losses,
                "win_rate": round(wins / max(wins + losses, 1) * 100, 1),
                "total_pnl_usd": round(total_pnl, 2),
                "trades": trades,
            }
        finally:
            conn.close()

    def get_journal_stats(self, user_id: str) -> dict:
        """
        Comprehensive stats: win rate, avg hold time, best/worst trades,
        P&L by regime, department accuracy.
        """
        conn = self._get_db()
        try:
            row = conn.execute(
                """SELECT
                       COUNT(*) as total_trades,
                       SUM(CASE WHEN pnl_usd > 0 THEN 1 ELSE 0 END) as wins,
                       SUM(CASE WHEN pnl_usd <= 0 AND exit_price IS NOT NULL
                           THEN 1 ELSE 0 END) as losses,
                       AVG(pnl_usd) as avg_pnl_usd,
                       AVG(pnl_pct) as avg_pnl_pct,
                       SUM(pnl_usd) as total_pnl_usd,
                       AVG(hold_duration_hours) as avg_hold_hours,
                       MAX(pnl_usd) as best_trade_usd,
                       MIN(pnl_usd) as worst_trade_usd,
                       MAX(pnl_pct) as best_trade_pct,
                       MIN(pnl_pct) as worst_trade_pct
                   FROM trading_journal
                   WHERE user_id = ? AND exit_price IS NOT NULL""",
                (user_id,),
            ).fetchone()

            stats = dict(row) if row else {}

            regime_rows = conn.execute(
                """SELECT regime_at_entry as regime,
                       COUNT(*) as trades,
                       AVG(pnl_pct) as avg_pnl_pct,
                       SUM(pnl_usd) as total_pnl_usd
                   FROM trading_journal
                   WHERE user_id = ? AND regime_at_entry IS NOT NULL
                         AND exit_price IS NOT NULL
                   GROUP BY regime_at_entry
                   ORDER BY total_pnl_usd DESC""",
                (user_id,),
            ).fetchall()

            asset_rows = conn.execute(
                """SELECT asset,
                       COUNT(*) as trades,
                       AVG(pnl_pct) as avg_pnl_pct,
                       SUM(pnl_usd) as total_pnl_usd
                   FROM trading_journal
                   WHERE user_id = ? AND exit_price IS NOT NULL
                   GROUP BY asset
                   ORDER BY total_pnl_usd DESC""",
                (user_id,),
            ).fetchall()

            action_rows = conn.execute(
                """SELECT user_action,
                       COUNT(*) as count,
                       AVG(pnl_usd) as avg_pnl
                   FROM trading_journal
                   WHERE user_id = ?
                   GROUP BY user_action""",
                (user_id,),
            ).fetchall()

            total = stats.get("total_trades", 0) or 0
            wins = stats.get("wins", 0) or 0
            losses = stats.get("losses", 0) or 0

            return {
                "user_id": user_id,
                "total_trades": total,
                "wins": wins,
                "losses": losses,
                "win_rate": round(wins / max(wins + losses, 1) * 100, 1),
                "avg_pnl_usd": round(stats.get("avg_pnl_usd") or 0, 2),
                "avg_pnl_pct": round(stats.get("avg_pnl_pct") or 0, 2),
                "total_pnl_usd": round(stats.get("total_pnl_usd") or 0, 2),
                "avg_hold_hours": round(stats.get("avg_hold_hours") or 0, 1),
                "best_trade": {
                    "pnl_usd": round(stats.get("best_trade_usd") or 0, 2),
                    "pnl_pct": round(stats.get("best_trade_pct") or 0, 2),
                },
                "worst_trade": {
                    "pnl_usd": round(stats.get("worst_trade_usd") or 0, 2),
                    "pnl_pct": round(stats.get("worst_trade_pct") or 0, 2),
                },
                "pnl_by_regime": [
                    {
                        "regime": r["regime"],
                        "trades": r["trades"],
                        "avg_pnl_pct": round(r["avg_pnl_pct"] or 0, 2),
                        "total_pnl_usd": round(r["total_pnl_usd"] or 0, 2),
                    }
                    for r in regime_rows
                ],
                "pnl_by_asset": [
                    {
                        "asset": r["asset"],
                        "trades": r["trades"],
                        "avg_pnl_pct": round(r["avg_pnl_pct"] or 0, 2),
                        "total_pnl_usd": round(r["total_pnl_usd"] or 0, 2),
                    }
                    for r in asset_rows
                ],
                "user_action_breakdown": [
                    {
                        "action": r["user_action"],
                        "count": r["count"],
                        "avg_pnl": round(r["avg_pnl"] or 0, 2),
                    }
                    for r in action_rows
                ],
            }
        finally:
            conn.close()

    def get_audit_log(self, user_id: str, days: int = 7) -> dict:
        """Get recent audit trail entries."""
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        conn = self._get_db()
        try:
            rows = conn.execute(
                """SELECT * FROM audit_trail
                   WHERE user_id = ? AND timestamp >= ?
                   ORDER BY timestamp DESC
                   LIMIT 500""",
                (user_id, cutoff),
            ).fetchall()

            entries = []
            for r in rows:
                entry = dict(r)
                for field in ("details", "decision_path"):
                    if entry.get(field):
                        try:
                            entry[field] = json.loads(entry[field])
                        except (json.JSONDecodeError, TypeError):
                            pass
                entries.append(entry)

            return {
                "user_id": user_id,
                "days": days,
                "total_entries": len(entries),
                "entries": entries,
            }
        finally:
            conn.close()

    def update_trust_level(self, user_id: str) -> dict:
        """
        Recalculate autonomy level (0-3) based on recent performance.

        Level 0: Manual -- all trades need approval
        Level 1: Assisted -- high-confidence trades auto-execute
        Level 2: Semi-auto -- most trades auto-execute with limits
        Level 3: Autonomous -- full auto within risk parameters
        """
        conn = self._get_db()
        try:
            cutoff = (
                datetime.now(timezone.utc) - timedelta(days=30)
            ).isoformat()
            row = conn.execute(
                """SELECT
                       COUNT(*) as total,
                       SUM(CASE WHEN pnl_usd > 0 THEN 1 ELSE 0 END) as wins,
                       AVG(pnl_usd) as avg_pnl,
                       SUM(pnl_usd) as total_pnl,
                       MIN(pnl_usd) as worst_loss
                   FROM trading_journal
                   WHERE user_id = ? AND timestamp >= ?
                         AND exit_price IS NOT NULL""",
                (user_id, cutoff),
            ).fetchone()

            total = row["total"] or 0
            wins = row["wins"] or 0
            total_pnl = row["total_pnl"] or 0
            worst_loss = row["worst_loss"] or 0

            win_rate = wins / max(total, 1) * 100

            # Simple Sharpe approximation
            pnl_rows = conn.execute(
                """SELECT pnl_pct FROM trading_journal
                   WHERE user_id = ? AND timestamp >= ?
                         AND exit_price IS NOT NULL
                   ORDER BY timestamp""",
                (user_id, cutoff),
            ).fetchall()

            returns = [r["pnl_pct"] or 0 for r in pnl_rows]
            if len(returns) >= 2:
                avg_ret = sum(returns) / len(returns)
                variance = sum((r - avg_ret) ** 2 for r in returns) / len(
                    returns
                )
                std_dev = variance ** 0.5
                sharpe = avg_ret / std_dev if std_dev > 0 else 0
            else:
                sharpe = 0

            # Max drawdown approximation
            max_dd = (
                abs(worst_loss / max(abs(total_pnl), 1)) * 100
                if total_pnl
                else 0
            )

            # Determine level
            old_level = self._get_current_trust_level(user_id, conn)

            if total < 10:
                new_level = 0
                reason = "Not enough trades (%d/10 minimum)" % total
            elif win_rate < 40 or max_dd > 30:
                new_level = 0
                reason = (
                    "Win rate %.0f%% or drawdown %.0f%% too high"
                    % (win_rate, max_dd)
                )
            elif win_rate >= 40 and total >= 10 and sharpe > 0:
                new_level = 1
                reason = "Consistent: %.0f%% WR, %.2f Sharpe" % (
                    win_rate, sharpe,
                )
            else:
                new_level = 0
                reason = "Metrics insufficient: WR=%.0f%%, Sharpe=%.2f" % (
                    win_rate, sharpe,
                )

            if win_rate >= 55 and total >= 25 and sharpe > 0.5 and max_dd < 20:
                new_level = 2
                reason = (
                    "Strong: %.0f%% WR, %.2f Sharpe, %.0f%% DD"
                    % (win_rate, sharpe, max_dd)
                )

            if win_rate >= 65 and total >= 50 and sharpe > 1.0 and max_dd < 15:
                new_level = 3
                reason = (
                    "Excellent: %.0f%% WR, %.2f Sharpe, %.0f%% DD"
                    % (win_rate, sharpe, max_dd)
                )

            # Record trust timeline entry
            trust_id = _gen_id()
            now = _now()
            conn.execute(
                """INSERT INTO trust_timeline
                   (id, user_id, timestamp, autonomy_level,
                    trades_completed, win_rate, sharpe_ratio,
                    max_drawdown, level_change_reason)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    trust_id, user_id, now, new_level, total,
                    round(win_rate, 1), round(sharpe, 2),
                    round(max_dd, 1), reason,
                ),
            )
            conn.commit()

            result = {
                "user_id": user_id,
                "autonomy_level": new_level,
                "previous_level": old_level,
                "level_changed": new_level != old_level,
                "trades_completed": total,
                "win_rate": round(win_rate, 1),
                "sharpe_ratio": round(sharpe, 2),
                "max_drawdown": round(max_dd, 1),
                "reason": reason,
                "timestamp": now,
            }

            if new_level != old_level:
                logger.info(
                    "Trust level changed for %s: %d -> %d (%s)",
                    user_id, old_level, new_level, reason,
                )

            return result
        finally:
            conn.close()

    def _get_current_trust_level(
        self, user_id: str, conn: sqlite3.Connection
    ) -> int:
        """Get the most recent trust level for a user."""
        row = conn.execute(
            """SELECT autonomy_level FROM trust_timeline
               WHERE user_id = ?
               ORDER BY timestamp DESC LIMIT 1""",
            (user_id,),
        ).fetchone()
        return row["autonomy_level"] if row else 0

    def get_trust_timeline(self, user_id: str) -> dict:
        """Get the full trust level history for a user."""
        conn = self._get_db()
        try:
            rows = conn.execute(
                """SELECT * FROM trust_timeline
                   WHERE user_id = ?
                   ORDER BY timestamp DESC
                   LIMIT 100""",
                (user_id,),
            ).fetchall()

            current = rows[0] if rows else None

            return {
                "user_id": user_id,
                "current_level": (
                    current["autonomy_level"] if current else 0
                ),
                "current_reason": (
                    current["level_change_reason"]
                    if current
                    else "No history"
                ),
                "history": [dict(r) for r in rows],
            }
        finally:
            conn.close()

    def export_track_record(self, user_id: str) -> dict:
        """
        Export full track record for VC/validation display.
        Includes all trades, cumulative P&L curve, and performance metrics.
        """
        conn = self._get_db()
        try:
            rows = conn.execute(
                """SELECT * FROM trading_journal
                   WHERE user_id = ?
                   ORDER BY timestamp ASC""",
                (user_id,),
            ).fetchall()

            trades = []
            cumulative_pnl = 0.0
            pnl_curve = []
            monthly = {}  # type: Dict[str, Dict]

            for r in rows:
                trade = dict(r)
                if trade.get("department_votes"):
                    try:
                        trade["department_votes"] = json.loads(
                            trade["department_votes"]
                        )
                    except (json.JSONDecodeError, TypeError):
                        pass

                pnl = trade.get("pnl_usd") or 0
                cumulative_pnl += pnl
                pnl_curve.append({
                    "timestamp": trade["timestamp"],
                    "pnl_usd": pnl,
                    "cumulative_pnl": round(cumulative_pnl, 2),
                })

                ts = trade.get("timestamp", "")
                month_key = ts[:7] if len(ts) >= 7 else "unknown"
                if month_key not in monthly:
                    monthly[month_key] = {
                        "trades": 0, "pnl_usd": 0, "wins": 0,
                    }
                monthly[month_key]["trades"] += 1
                monthly[month_key]["pnl_usd"] += pnl
                if pnl > 0:
                    monthly[month_key]["wins"] += 1

                trades.append(trade)

            stats = self.get_journal_stats(user_id)
            trust = self.get_trust_timeline(user_id)

            return {
                "user_id": user_id,
                "generated_at": _now(),
                "total_trades": len(trades),
                "cumulative_pnl_usd": round(cumulative_pnl, 2),
                "stats": stats,
                "trust": trust,
                "pnl_curve": pnl_curve,
                "monthly_breakdown": [
                    {
                        "month": k,
                        "trades": v["trades"],
                        "pnl_usd": round(v["pnl_usd"], 2),
                        "win_rate": round(
                            v["wins"] / max(v["trades"], 1) * 100, 1
                        ),
                    }
                    for k, v in sorted(monthly.items())
                ],
                "trades": trades,
            }
        finally:
            conn.close()

    def get_department_accuracy(self) -> dict:
        """
        Analyze which departments were right/wrong over time
        by comparing department votes against trade outcomes.
        """
        conn = self._get_db()
        try:
            rows = conn.execute(
                """SELECT department_votes, pnl_usd, direction
                   FROM trading_journal
                   WHERE department_votes IS NOT NULL
                         AND exit_price IS NOT NULL
                         AND pnl_usd IS NOT NULL""",
            ).fetchall()

            dept_stats = {}  # type: Dict[str, Dict]
            for r in rows:
                try:
                    votes = (
                        json.loads(r["department_votes"])
                        if r["department_votes"]
                        else {}
                    )
                except (json.JSONDecodeError, TypeError):
                    continue

                is_win = (r["pnl_usd"] or 0) > 0

                for dept, vote in votes.items():
                    if dept not in dept_stats:
                        dept_stats[dept] = {
                            "correct": 0, "incorrect": 0, "total": 0,
                        }

                    dept_stats[dept]["total"] += 1

                    vote_str = str(vote).lower() if vote else ""
                    voted_bullish = any(
                        w in vote_str
                        for w in (
                            "approve", "bull", "long", "buy", "yes",
                        )
                    )
                    voted_bearish = any(
                        w in vote_str
                        for w in (
                            "reject", "bear", "short", "sell", "no",
                            "veto",
                        )
                    )

                    if (voted_bullish and is_win) or (
                        voted_bearish and not is_win
                    ):
                        dept_stats[dept]["correct"] += 1
                    elif voted_bullish or voted_bearish:
                        dept_stats[dept]["incorrect"] += 1

            results = []
            for dept, s in sorted(
                dept_stats.items(),
                key=lambda x: x[1]["total"],
                reverse=True,
            ):
                accuracy = (
                    s["correct"]
                    / max(s["correct"] + s["incorrect"], 1)
                    * 100
                )
                results.append({
                    "department": dept,
                    "total_votes": s["total"],
                    "correct": s["correct"],
                    "incorrect": s["incorrect"],
                    "accuracy_pct": round(accuracy, 1),
                })

            return {
                "departments": results,
                "total_trades_analyzed": len(rows),
            }
        finally:
            conn.close()

    def sync_paper_trades(self, user_id: str = "default") -> dict:
        """
        Sync closed paper trades into the journal if not already recorded.
        Uses the same atlas.db where paper_positions may live.
        """
        synced = 0
        errors = 0

        conn = self._get_db()
        try:
            # Check if paper_positions table exists
            tables = conn.execute(
                "SELECT name FROM sqlite_master "
                "WHERE type='table' AND name='paper_positions'"
            ).fetchone()
            if not tables:
                return {
                    "synced": 0,
                    "errors": 0,
                    "message": "No paper_positions table found",
                }

            # Get closed positions
            closed = conn.execute(
                """SELECT p.*, t.created_at as trade_time
                   FROM paper_positions p
                   LEFT JOIN paper_trades t
                       ON t.position_id = p.id AND t.action = 'close'
                   WHERE p.user_id = ? AND p.status LIKE 'closed%%'
                   ORDER BY p.closed_at DESC
                   LIMIT 200""",
                (user_id,),
            ).fetchall()

            # Get already-recorded trade_ids
            existing_rows = conn.execute(
                "SELECT trade_id FROM trading_journal "
                "WHERE user_id = ? AND trade_id IS NOT NULL",
                (user_id,),
            ).fetchall()
            existing = {r["trade_id"] for r in existing_rows}
        finally:
            conn.close()

        for pos in closed:
            pos_id = pos["id"]
            if pos_id in existing:
                continue

            try:
                hold_hours = None
                if pos["opened_at"] and pos["closed_at"]:
                    try:
                        opened = datetime.fromisoformat(
                            pos["opened_at"].replace("Z", "+00:00")
                        )
                        closed_at = datetime.fromisoformat(
                            pos["closed_at"].replace("Z", "+00:00")
                        )
                        hold_hours = (
                            (closed_at - opened).total_seconds() / 3600
                        )
                    except (ValueError, TypeError):
                        pass

                self.record_trade({
                    "user_id": user_id,
                    "trade_id": pos_id,
                    "asset": pos["asset"],
                    "direction": pos["direction"],
                    "entry_price": pos["entry_price"],
                    "exit_price": pos["current_price"],
                    "pnl_usd": pos["pnl_usd"] or 0,
                    "pnl_pct": pos["pnl_pct"] or 0,
                    "atlas_score": pos["atlas_score"],
                    "department_votes": {},
                    "regime_at_entry": None,
                    "user_action": "approved",
                    "hold_duration_hours": hold_hours,
                    "notes": "Synced from paper trading. Status: %s"
                             % pos["status"],
                    "source_system": "paper_trading_sync",
                })
                synced += 1
            except Exception as e:
                logger.warning(
                    "Failed to sync position %s: %s", pos_id, e,
                )
                errors += 1

        return {"synced": synced, "errors": errors}
