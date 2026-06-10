import json

path = '/var/www/aitrading/ai-engine/atlas_org/agents/historical_replay.py'

with open(path, 'r') as f:
    content = f.read()

# 1. Add new tables to _SCHEMA (before the closing triple-quote)
new_tables = """
CREATE TABLE IF NOT EXISTS replay_sessions (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    replay_id         TEXT NOT NULL UNIQUE,
    start_time        TEXT,
    end_time          TEXT,
    assets            TEXT,
    days_replayed     INTEGER,
    total_trades      INTEGER DEFAULT 0,
    win_rate          REAL,
    total_return_pct  REAL,
    sharpe            REAL,
    max_drawdown      REAL,
    status            TEXT DEFAULT 'running'
);

CREATE TABLE IF NOT EXISTS replay_daily_snapshots (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    replay_id       TEXT NOT NULL,
    date_simulated  TEXT,
    portfolio_value REAL,
    cash            REAL,
    positions_count INTEGER DEFAULT 0,
    daily_return_pct REAL
);

CREATE INDEX IF NOT EXISTS idx_replay_sessions_id ON replay_sessions(replay_id);
CREATE INDEX IF NOT EXISTS idx_replay_snapshots_id ON replay_daily_snapshots(replay_id);
"""

# Insert before the closing """ of _SCHEMA
old_schema_end = '    FOREIGN KEY (replay_id) REFERENCES replay_runs(id)\n);\n"""'
new_schema_end = '    FOREIGN KEY (replay_id) REFERENCES replay_runs(id)\n);\n' + new_tables + '"""'
content = content.replace(old_schema_end, new_schema_end)

# 2. Add new methods before the CLI section
new_methods = '''
    # ── New persistence methods (replay_sessions / replay_daily_snapshots) ─

    def save_replay_session(self, replay_id, assets, days,
                            start_time, status="running",
                            end_time=None, total_trades=0,
                            win_rate=0, total_return_pct=0,
                            sharpe=0, max_drawdown=0):
        """Insert or update a replay session record."""
        with self._conn() as conn:
            existing = conn.execute(
                "SELECT id FROM replay_sessions WHERE replay_id = ?", (replay_id,)
            ).fetchone()
            if existing:
                conn.execute(
                    """UPDATE replay_sessions
                       SET end_time=?, total_trades=?, win_rate=?,
                           total_return_pct=?, sharpe=?, max_drawdown=?, status=?
                       WHERE replay_id=?""",
                    (end_time, total_trades, round(win_rate, 2),
                     round(total_return_pct, 2), round(sharpe, 4),
                     round(max_drawdown, 4), status, replay_id),
                )
            else:
                conn.execute(
                    """INSERT INTO replay_sessions
                       (replay_id, start_time, end_time, assets, days_replayed,
                        total_trades, win_rate, total_return_pct, sharpe,
                        max_drawdown, status)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
                    (replay_id, start_time, end_time, json.dumps(assets), days,
                     total_trades, round(win_rate, 2), round(total_return_pct, 2),
                     round(sharpe, 4), round(max_drawdown, 4), status),
                )
            conn.commit()

    def save_replay_trade(self, trade):
        """Save a single trade to replay_trades (if not already saved)."""
        with self._conn() as conn:
            existing = conn.execute(
                "SELECT id FROM replay_trades WHERE id = ?", (trade.get("id"),)
            ).fetchone()
            if not existing:
                conn.execute(
                    """INSERT INTO replay_trades
                       (id, replay_id, day, asset, direction, entry_price, exit_price,
                        size, pnl, atlas_score, regime, stop_loss, take_profit,
                        opened_day, closed_day)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                    (trade["id"], trade["replay_id"], trade["day"], trade["asset"],
                     trade["direction"], trade["entry_price"], trade.get("exit_price"),
                     trade["size"], trade.get("pnl"), trade.get("atlas_score"),
                     trade.get("regime"), trade.get("stop_loss"), trade.get("take_profit"),
                     trade.get("opened_day"), trade.get("closed_day")),
                )
                conn.commit()

    def save_daily_snapshot(self, replay_id, date_simulated,
                            portfolio_value, cash,
                            positions_count, daily_return_pct):
        """Save a daily portfolio snapshot to replay_daily_snapshots."""
        with self._conn() as conn:
            conn.execute(
                """INSERT INTO replay_daily_snapshots
                   (replay_id, date_simulated, portfolio_value, cash,
                    positions_count, daily_return_pct)
                   VALUES (?,?,?,?,?,?)""",
                (replay_id, date_simulated, round(portfolio_value, 2),
                 round(cash, 2), positions_count, round(daily_return_pct, 6)),
            )
            conn.commit()

    def list_replays(self):
        """List all replay sessions (combines both tables)."""
        results = []
        with self._conn() as conn:
            # From new replay_sessions table
            rows = conn.execute(
                "SELECT * FROM replay_sessions ORDER BY start_time DESC"
            ).fetchall()
            for r in rows:
                d = dict(r)
                if d.get("assets"):
                    try:
                        d["assets"] = json.loads(d["assets"])
                    except Exception:
                        pass
                d["source"] = "replay_sessions"
                results.append(d)

            # From legacy replay_runs table
            legacy = conn.execute(
                "SELECT * FROM replay_runs ORDER BY started_at DESC"
            ).fetchall()
            seen_ids = {r.get("replay_id") for r in results}
            for r in legacy:
                d = dict(r)
                if d.get("id") not in seen_ids:
                    if d.get("assets"):
                        try:
                            d["assets"] = json.loads(d["assets"])
                        except Exception:
                            pass
                    d["source"] = "replay_runs"
                    d["replay_id"] = d["id"]
                    results.append(d)

        return results

'''

# Insert before the CLI entry point
cli_marker = "# " + chr(9472) * 70 + "\n# CLI entry point"
content = content.replace(cli_marker, new_methods + cli_marker)

# 3. Wire save_replay_session into run_replay
# Add session save at the start
old_start = '        log.info("Starting historical replay %s: assets=%s days=%d balance=%.2f",'
new_start = '        # Save initial session record\n        self.save_replay_session(replay_id, assets, days, started_at, status="running")\n\n        log.info("Starting historical replay %s: assets=%s days=%d balance=%.2f",'
content = content.replace(old_start, new_start)

# Add daily snapshot saves inside the equity curve recording block
old_equity = '            equity_curve.append({'
new_equity = '            # Save daily snapshot to new table\n            self.save_daily_snapshot(\n                replay_id, date_str,\n                portfolio_value=round(equity, 2),\n                cash=round(cash, 2),\n                positions_count=len(open_positions),\n                daily_return_pct=round(daily_return, 6),\n            )\n\n            equity_curve.append({'
content = content.replace(old_equity, new_equity)

# Update session record after completion
old_return = '        log.info("Replay %s complete:'
new_return = '        # Update session record with final results\n        self.save_replay_session(\n            replay_id, assets, days, started_at,\n            status="completed", end_time=completed_at,\n            total_trades=len(closed_trades), win_rate=win_rate,\n            total_return_pct=total_return, sharpe=sharpe,\n            max_drawdown=max_dd,\n        )\n\n        log.info("Replay %s complete:'
content = content.replace(old_return, new_return)

with open(path, 'w') as f:
    f.write(content)

print('Patched historical_replay.py successfully')
