# Atlas Intelligence — Live Track Record

Automated trade logs from Atlas, a Personal AI Trading Intelligence Organization.

## What This Repo Contains

**No source code.** Only verifiable trading data.

| Folder | Contents | Frequency |
|--------|----------|-----------|
| `snapshots/` | Hourly portfolio snapshots (value, positions, P&L) | Every hour |
| `trades/` | All executed trades with entry, exit, fill prices | Daily |
| `daily/` | Daily performance summary (win rate, P&L, Sharpe) | Daily |
| `backtests/` | Strategy backtest results on historical data | On demand |

## System Overview

- **93 backend agent modules** powering autonomous decisions
- **24 cron jobs** running 24/7 (market scanning, trading, analysis)
- **5 trading strategies** with Darwinian capital allocation
- **Live on Phemex Testnet** — real order books, real fills
- **122,138 training pairs** for fine-tuned Qwen 2.5 3B model

## How It Works

Atlas scans 26 crypto assets every 15 minutes. When signals align (RSI, SMA crossover, breakout, volume spike, regime detection), it executes trades with:
- 2% risk per trade
- 5% stop loss
- 10% take profit
- Max 5 concurrent positions
- Full audit trail on every decision

Every trade, every decision, every outcome is logged here. This is Atlas proving itself.

## Verification

All data is generated automatically by server-side cron jobs. No manual editing. Git commit history shows the automated push cadence.
