"""
PHASE 4 — STRATEGY ATLAS TRAINING
====================================
Goal: Build and evaluate trade setups.

9 Core Skills:
1. Entry Logic — valid entries, multi-factor confirmation, checklists
2. Exit Logic — profit-taking, tiered exits, trailing stops, time-based exits
3. Position Sizing — 1-2% rule, Kelly criterion, conviction-based adjustments
4. Risk/Reward — minimum R:R ratios, calculating from levels, skipping low R:R
5. Scalping — sub-1-hour trades, tight stops, high frequency
6. Swing Trading — multi-day holds, 4H/daily setups, patience
7. Trend Following — EMA systems, adding to winners, pyramiding
8. Mean Reversion — buying oversold, selling overbought, extremes
9. Strategy Comparison — evaluating strategies, backtesting, regime selection

Target: All skills at 100%
"""
import json, time, random, requests, os
from datetime import datetime

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "surge-atlas-v2"
OUTPUT_DIR = "/var/www/aitrading/ai-engine/atlas_org/training/trading_org"
SCORES_FILE = "/var/www/aitrading/ai-engine/atlas_org/training/trading_org/phase4_scores.json"
os.makedirs(OUTPUT_DIR, exist_ok=True)

def ask(prompt, timeout=180):
    try:
        r = requests.post(OLLAMA_URL, json={"model": MODEL, "prompt": prompt, "stream": False}, timeout=timeout)
        if r.ok: return r.json().get("response", "").strip()
    except: pass
    return ""

def score_response(response, criteria):
    if not response or len(response) < 20: return 0
    score = 0
    r = response.lower()
    if len(response) > 100: score += 5
    if len(response) > 250: score += 5
    if len(response) > 400: score += 5
    if any(c.isdigit() for c in response): score += 10
    if any(w in r for w in ['because', 'therefore', 'this means', 'the reason']): score += 5
    if any(w in r for w in ['first', 'second', '1.', '2.', 'step']): score += 5
    if any(w in r for w in ['%', 'stop loss', 'take profit', 'risk reward', 'r:r', 'entry', 'exit']): score += 5
    if any(w in r for w in ['example', 'scenario', 'in practice', 'historically']): score += 10
    for c in criteria:
        if c.lower() in r: score += min(8, 50 // max(len(criteria), 1))
    return min(100, score)

SKILL_SCORES = {
    "entry_logic": {"total_tests": 0, "total_score": 0, "level": 0},
    "exit_logic": {"total_tests": 0, "total_score": 0, "level": 0},
    "position_sizing": {"total_tests": 0, "total_score": 0, "level": 0},
    "risk_reward": {"total_tests": 0, "total_score": 0, "level": 0},
    "scalping": {"total_tests": 0, "total_score": 0, "level": 0},
    "swing_trading": {"total_tests": 0, "total_score": 0, "level": 0},
    "trend_following": {"total_tests": 0, "total_score": 0, "level": 0},
    "mean_reversion": {"total_tests": 0, "total_score": 0, "level": 0},
    "strategy_comparison": {"total_tests": 0, "total_score": 0, "level": 0},
}

def load_scores():
    global SKILL_SCORES
    if os.path.exists(SCORES_FILE):
        with open(SCORES_FILE) as f: SKILL_SCORES = json.load(f)

def save_scores():
    with open(SCORES_FILE, "w") as f: json.dump(SKILL_SCORES, f, indent=2)

def update_score(skill, score):
    SKILL_SCORES[skill]["total_tests"] += 1
    SKILL_SCORES[skill]["total_score"] += score
    SKILL_SCORES[skill]["level"] = round(SKILL_SCORES[skill]["total_score"] / max(SKILL_SCORES[skill]["total_tests"], 1))
    save_scores()

def get_overall(): return round(sum(s["level"] for s in SKILL_SCORES.values()) / len(SKILL_SCORES))

def print_status():
    print(f"\n{'='*55}")
    print(f"STRATEGY ATLAS — PHASE 4 STATUS")
    print(f"{'='*55}")
    for skill, d in SKILL_SCORES.items():
        bar = '█' * (d['level'] // 5) + '░' * (20 - d['level'] // 5)
        print(f"  {skill:<25} [{bar}] {d['level']:>3}% ({d['total_tests']} tests)")
    print(f"  {'─'*53}")
    print(f"  {'OVERALL LEVEL':<25} {get_overall():>3}% | Target: 100%")

ALL_EXERCISES = {
    "entry_logic": [
        {"prompt": "You have a $50K account. BTC is at $67,200 on the 4H chart. The 21 EMA just crossed above the 50 EMA. RSI is 58. Volume on the last 3 green candles is 1.8x average. The previous resistance at $66,800 was broken and retested as support — the retest candle showed strong buying with a long lower wick. Funding rate is neutral at 0.01%. Your entry checklist requires: trend alignment, key level confirmation, volume, momentum, and funding. Score each criterion 1-10 and decide if this is a valid entry. If yes, give exact entry price, stop, and target.", "criteria": ["checklist scoring", "trend aligned bullish", "key level confirmed", "volume confirms", "momentum adequate", "funding neutral good", "specific entry price", "stop and target with math"]},
        {"prompt": "You have been waiting 6 days for a BTC pullback to the 21 EMA on the daily. Price finally touches it at $62,400. But the touch happens during low-volume Asian session at 3am your time. Your system says enter on EMA touch. But you are sleepy, the Asian session often produces fakeouts, and you cannot actively manage the trade for 6 hours. Do you: (A) enter now with a wider stop, (B) set a limit order at EMA and go to sleep, (C) wait for the London open to confirm, or (D) skip this instance? Analyze each option with probability-weighted outcomes.", "criteria": ["session context matters", "asian fakeout risk", "limit order pros and cons", "london confirmation best", "probability-weighted analysis", "cannot manage is a factor", "each option analyzed", "discipline over fomo"]},
        {"prompt": "Multi-timeframe confirmation: BTC daily is bullish (above 200 EMA, RSI 61). 4H just turned bearish (RSI broke below 50, EMA cross down). 1H is deeply oversold (RSI 22). Which timeframe wins? Do you buy the 1H oversold in the daily uptrend, or respect the 4H bearish turn? Give the specific framework for resolving multi-timeframe conflicts and when lower timeframe signals override higher timeframe context.", "criteria": ["higher timeframe dominant", "daily bullish context", "4h bearish is pullback not reversal", "1h oversold in uptrend is opportunity", "buy the pullback", "multi-timeframe framework", "when lower overrides higher", "specific resolution rules"]},
        {"prompt": "You identified an A+ setup on ETH: bull flag on the 4H, volume drying up in the flag, RSI resetting from 70 to 52, touching the 21 EMA perfectly. But you already have a BTC long open that is using 60% of your risk budget. The ETH setup has a 0.82 correlation with BTC. Do you take the ETH trade knowing your portfolio correlation is already high? What is the maximum correlated exposure rule and how do you calculate effective portfolio risk when adding correlated positions?", "criteria": ["correlation risk", "0.82 correlation dangerous", "portfolio risk calculation", "max correlated exposure", "reduce btc or skip eth", "not about individual trade", "portfolio-level thinking", "effective risk higher than sum"]},
        {"prompt": "Your entry system has a 52% win rate with 2.3:1 average R:R. Over 200 trades this is highly profitable. But you just had 7 losers in a row and your confidence is shattered. The 8th setup appears — it meets ALL your criteria perfectly. This is mathematically identical to any other setup. But psychologically you are terrified. What does a systematic trader do? Explain the math of why skipping valid setups is MORE costly than taking the next loss, and give 3 specific techniques for executing when confidence is low.", "criteria": ["take the trade", "math demands consistency", "skipping erodes edge", "7 losers is normal at 52%", "expected max streak", "3 techniques for confidence", "systematic over emotional", "process over outcome"]},
    ],
    "exit_logic": [
        {"prompt": "You entered BTC long at $61,000. Your original plan: TP1 at $65,000 (close 30%), TP2 at $68,000 (close 30%), trail the remaining 40% with a 2x ATR stop. Price hit $65,000 — you closed 30%. Price then pulled back to $63,200 and you felt panic. Now it is at $67,500 moving toward TP2. But the pullback to $63,200 put your trailing stop at $64,100 (2x ATR from the $67,500 high). Suddenly SOL is showing an even better setup. Do you close BTC to free up capital for SOL, or stick to your original plan? Walk through the decision framework.", "criteria": ["stick to plan", "opportunity cost consideration", "sol setup independent", "original plan working", "dont close winners for new trades", "capital allocation framework", "trail stop doing its job", "decision framework structured"]},
        {"prompt": "Time-based exits: You entered a BTC swing trade expecting a move within 5 days based on the setup pattern. It has been 9 days. Price has not hit your stop OR your target. It is just... sitting there, 0.8% above your entry. Your capital is locked. Explain why time-based exits exist, when to use them, and the specific rule for this situation. What if price moves immediately after you exit? How do you handle that psychologically?", "criteria": ["time decay concept", "capital efficiency", "if thesis expired exit", "specific time rules", "opportunity cost of waiting", "re-entry is always possible", "no attachment to trade", "psychological handling"]},
        {"prompt": "You are short ETH from $3,900. Price dropped to $3,400 — you are up 12.8%. Your target is $3,100. But you notice: volume is declining on the move down, RSI hit 25 on the 4H (deeply oversold), a major support zone sits at $3,350, and there is a Dencun upgrade catalyst in 5 days that could flip sentiment. Do you hold to your $3,100 target or exit here? Give the exact probability-weighted expected value calculation for holding vs exiting now.", "criteria": ["multiple warning signs", "declining volume bearish for shorts", "rsi oversold bounce likely", "support zone nearby", "catalyst upcoming", "probability weighted ev", "likely should exit most", "expected value calculation"]},
        {"prompt": "Design the 'perfect' exit framework that handles all scenarios: (1) price hits target, (2) price hits stop, (3) price does nothing for X days, (4) thesis changes mid-trade, (5) correlated asset signals danger, (6) macro event incoming, (7) position becomes too large due to profits. For each scenario, give the specific action and the logic. This framework should be your permanent exit protocol.", "criteria": ["7 scenarios covered", "specific action each", "target hit partial or full", "stop hit no question", "time exit rule", "thesis change close immediately", "correlation warning reduce", "macro event reduce", "position sizing rebalance"]},
        {"prompt": "Your trailing stop system: you use 2x ATR trailing on the 4H for swing trades. ATR(14) on BTC/USDT 4H is currently $1,100. You entered at $60,000, price high was $67,300. Your trailing stop is at $67,300 - (2 x $1,100) = $65,100. But volatility just expanded — ATR jumped to $1,600 due to a news event. Does your trailing stop update to $67,300 - $3,200 = $64,100? Or do you keep it at $65,100? Explain the 'ratchet' principle and why trailing stops should only move in your favor.", "criteria": ["ratchet only moves in favor", "never move stop backward", "keep at 65100", "atr expansion after entry", "protect profits", "new atr for new trades", "principle explanation", "specific answer 65100"]},
    ],
    "position_sizing": [
        {"prompt": "You have a $50K account, 58% win rate, average 2.1:1 R:R. BTC is in a bull high-volatility regime. SOL setup has 3 confirmations but is correlated 0.78 with your existing BTC long which is risking 1.5% of account. Calculate the correct position size for the SOL trade and explain your reasoning. Include: base risk calculation, correlation adjustment, volatility regime adjustment, and final position size in dollars.", "criteria": ["base 1-2% risk", "correlation reduces available risk", "0.78 correlation adjustment formula", "volatility regime reduces size", "account for existing btc exposure", "final dollar amount specific", "math shown step by step", "reasoning clear"]},
        {"prompt": "Kelly Criterion says your optimal bet size is 18% per trade based on your 61% win rate and 2.5:1 R:R. But you know full Kelly is suicidal in practice. Calculate half-Kelly, quarter-Kelly, and explain which you would use for: (A) your main strategy in normal conditions, (B) a high-conviction A+ setup, (C) an experimental new strategy you are testing, (D) during a drawdown when you have lost 15% of account. Show the math and reasoning for each.", "criteria": ["kelly formula shown", "18% full kelly", "9% half kelly", "4.5% quarter kelly", "normal use quarter kelly", "a+ setup half kelly max", "experimental tiny size", "drawdown reduce further", "math for each"]},
        {"prompt": "Position sizing disaster scenario: You have 4 open positions, each risking 2% of your $100K account. All 4 are crypto longs with correlations between 0.7-0.9. BTC suddenly dumps 8% in 1 hour. All 4 positions hit their stops simultaneously. What is your actual loss? It is not 8%. Calculate the real drawdown including slippage (assume 0.3% slippage per position during crash), and explain why correlated positions with independent 2% risk actually create 10%+ portfolio risk.", "criteria": ["4 x 2% = 8% if independent", "correlation means simultaneous", "slippage adds 0.3% x 4", "real loss 8% + slippage", "could be worse with gaps", "portfolio risk not sum of individual", "correlated positions compound", "solution is reduce per position"]},
        {"prompt": "Volatility-adjusted position sizing: BTC ATR(14) on daily is $2,800 (4.1% of price). SOL ATR(14) on daily is $12.50 (7.8% of price). You want to risk 1% of your $75K account ($750) on each trade. Calculate the position size for each coin so that a 1-ATR move against you equals your risk amount. Why is this superior to fixed-percentage position sizing? Show the complete calculation.", "criteria": ["btc position = 750/2800", "sol position = 750/12.50", "volatility normalization", "equal risk per atr", "btc larger position dollar", "sol smaller position dollar", "superior because adapts", "complete calculation shown"]},
        {"prompt": "You are scaling into a BTC long using 3 entries. Entry 1: $60,000 (40% of total position). Entry 2: $58,500 (35% of total position, only if price retests and holds). Entry 3: $56,800 (25% of total position, only if deeper pullback with volume). Total intended position: $30,000. Calculate: (A) dollar amount at each entry, (B) your average entry if all 3 fill, (C) your average entry if only first 2 fill, (D) where your stop goes and total risk in each scenario. Explain why this is superior to a single $30K entry at $60,000.", "criteria": ["entry 1 = $12000", "entry 2 = $10500", "entry 3 = $7500", "average all 3 = $58,575", "average first 2 = $59,300 approx", "stop below entry 3", "total risk calculated", "superior because better average"]},
    ],
    "risk_reward": [
        {"prompt": "BTC setup: entry at $64,200, stop at $62,500, target at $69,800. Calculate the R:R. Now consider that your win rate on similar setups is 48%. Calculate the expectancy per trade. Is this trade worth taking? What is the minimum win rate needed to make this R:R profitable? Show all math.", "criteria": ["risk = $1700", "reward = $5600", "r:r = 3.29:1", "expectancy formula", "48% win rate profitable", "minimum win rate calculation", "math shown", "worth taking yes"]},
        {"prompt": "You see two setups: Setup A has 1.5:1 R:R with 65% win rate. Setup B has 4:1 R:R with 35% win rate. Calculate the expectancy of each. Which is more profitable per trade? Which would you prefer to trade 100 times? Now factor in that Setup A requires 3 hours at the screen (scalp) while Setup B is set-and-forget (swing). Calculate the profit per hour of screen time. Which is the better use of your time?", "criteria": ["setup a expectancy", "setup b expectancy", "per trade comparison", "over 100 trades", "time factor", "profit per hour", "setup b likely better per hour", "math for both"]},
        {"prompt": "The R:R trap: A trader only takes trades with minimum 3:1 R:R. Sounds disciplined. But their win rate dropped to 28% because they are setting unrealistic targets to force 3:1 on every trade. Their actual expectancy is NEGATIVE. Explain why minimum R:R rules without context destroy accounts. What should the rule actually be? How do you set R:R based on market structure rather than arbitrary minimums?", "criteria": ["forced r:r is bad", "structure determines target", "win rate and r:r linked", "inverse relationship", "expectancy is what matters", "market structure sets levels", "realistic targets", "flexible framework"]},
        {"prompt": "BTC is at $63,000. You identify resistance at $64,800 and support at $61,200. You want to long. Your entry is $63,000, stop below support at $61,000, target at resistance $64,800. R:R = $1,800 reward / $2,000 risk = 0.9:1. This is below 1:1. Most would skip it. But your win rate on this pattern (bounce from 21 EMA to resistance) is 72%. Calculate the expectancy. Should you take it? Explain when sub-1:1 R:R trades are actually profitable and when they are traps.", "criteria": ["0.9:1 r:r calculated", "72% win rate", "expectancy positive", "sub 1:1 can be profitable", "depends on win rate", "expectancy calculation", "when its a trap low win rate", "math proves worth taking"]},
        {"prompt": "Dynamic R:R during a trade: You entered BTC long at $60,000 with stop at $58,500 and target at $66,000. Original R:R was 4:1. Price has moved to $63,000. Your stop is at breakeven ($60,000). Your remaining risk is $0 (house money). Your remaining reward is $3,000. Your R:R is now infinity:1. But is this the right way to think about it? Explain why 'risk-free' trades are a myth, how to properly calculate forward R:R from current price, and whether you should adjust your target now that structure has changed.", "criteria": ["risk free is myth", "opportunity cost exists", "forward r:r from current price", "recalculate with new structure", "new stop new target", "market doesn't care about entry", "adjust if structure changes", "current price is what matters"]},
    ],
    "scalping": [
        {"prompt": "You are scalping BTC on the 5-minute chart. Current price: $64,150. You see a setup: price wicked below the 5m 50 EMA, RSI bounced from 30, volume spike on the recovery candle, and there is a 1-minute order block at $64,080. You enter long at $64,120 with a stop at $64,020 (10 ticks, $100 risk on your 0.1 BTC position). Target: $64,350 (2.3:1 R:R). The spread is $5, maker fee is 0.02%, taker fee is 0.05%. Calculate your actual R:R after all costs. Is this still profitable?", "criteria": ["spread cost $5", "fee calculation", "entry taker fee", "exit maker or taker", "total costs reduce r:r", "actual r:r after costs", "still profitable check", "costs matter at scalp level"]},
        {"prompt": "Scalping requires a different psychology than swing trading. You will take 20-40 trades per day. Your win rate is 55% with 1.5:1 average R:R. After 8 consecutive losses (which WILL happen statistically), you must take the 9th trade without hesitation. Design a complete scalping routine: pre-session checklist, maximum loss per day (circuit breaker), maximum trades per session, what to do after 3 consecutive losses, and end-of-day review process.", "criteria": ["pre-session checklist", "daily max loss rule", "circuit breaker specific", "max trades per session", "3 loss rule reduce size", "end of day review", "psychology management", "specific numbers"]},
        {"prompt": "BTC is in a choppy range on the 5m chart. You have taken 6 scalps today: 3 winners (+$45, +$62, +$38) and 3 losers (-$50, -$55, -$48). Net: -$8 after 6 trades and 3 hours of screen time. The range is tightening — a breakout or breakdown is forming. Do you keep scalping the range, wait for the breakout, or stop for the day? Explain the concept of 'edge degradation in chop' and when a scalper should sit on their hands.", "criteria": ["chop kills scalpers", "edge degraded in range", "stop or wait for breakout", "net negative means no edge today", "recognize environment change", "tightening range = breakout soon", "patience after chop", "sit on hands"]},
        {"prompt": "Order flow scalping: You are watching the BTC order book and see a $15M bid wall at $63,800, current price $64,000. Aggressive selling is hitting the $64,000 level — 400 BTC sold in 2 minutes. The bid wall at $63,800 is absorbing all the selling without breaking. This is likely institutional accumulation using the wall as support. Design the exact scalp: entry, stop, target, size, and the specific conditions that invalidate this read (what if the wall is pulled?).", "criteria": ["wall as support", "institutional accumulation", "entry above wall", "stop if wall pulled", "specific invalidation", "wall pulling risk", "target based on absorption", "order flow reading"]},
        {"prompt": "You have been scalping for 6 months. Your data: 1,847 trades, 54.2% win rate, 1.4:1 average R:R, average trade duration 12 minutes, best hour 9-10am UTC, worst hour 2-3pm UTC, Mondays are worst day. Using this data, optimize your scalping strategy: what hours should you trade, what day to avoid, how to improve win rate by 2-3% through time filtering, and what your projected monthly income is on a $25K account risking 0.5% per trade.", "criteria": ["filter to best hours", "avoid 2-3pm", "avoid mondays", "time filtering improves edge", "projected income calculation", "0.5% risk per trade", "monthly trade count filtered", "income projection specific"]},
    ],
    "swing_trading": [
        {"prompt": "BTC has been trending up for 3 weeks. You identify a swing setup on the daily chart: price pulled back to the 21 EMA at $61,400, daily RSI reset from 72 to 48, volume declined during the pullback (healthy), and the 50 EMA is sloping up at $58,200. You enter long at $61,500 with stop below the 50 EMA at $57,800. Target: previous high at $69,500. Holding period estimate: 7-14 days. Your account is $80K. Calculate position size at 1.5% risk, the R:R, and explain why the daily timeframe gives you an edge that the 1H does not.", "criteria": ["risk = $1200 (1.5% of 80k)", "position size = 1200/3700", "r:r = 8000/3700 = 2.16:1", "daily timeframe advantage", "less noise", "clear structure", "hold 7-14 days", "21 ema pullback in uptrend"]},
        {"prompt": "You entered a SOL swing trade 4 days ago. Your thesis: SOL breaks above $185 resistance and runs to $220. Entry was $187, stop at $178, target $220. It is day 4 and SOL is at $191 — barely moved. It has been consolidating between $188-$193. Your thesis isn't invalidated but it isn't playing out either. How long do you give a swing trade to 'work'? What is the difference between a trade that needs time vs a trade that is dead? Give specific criteria for time-based management of swing trades.", "criteria": ["not invalidated but slow", "time limit for swings", "consolidation could be building", "above entry is positive", "specific time criteria", "dead trade vs slow trade", "patience in swing trading", "let it develop if structure holds"]},
        {"prompt": "You are holding 3 swing positions: BTC long (entered 5 days ago, +4.2%), ETH long (entered 3 days ago, +1.8%), SOL long (entered 7 days ago, +8.5%). All three are crypto longs in a bull trend. Suddenly a macro shock hits — US 10Y yield spikes from 4.2% to 4.8% in one day. BTC drops 3% immediately. Your stops haven't been hit. What do you do? Close all three proactively? Trail stops tighter? Hold through? Explain how swing traders should handle unexpected macro events that don't trigger stops but change the environment.", "criteria": ["macro shock assessment", "not panic sell", "tighten stops reasonable", "reduce exposure partially", "assess if trend broken", "environment changed", "partial close possible", "different from stop being hit"]},
        {"prompt": "The 'weekend gap' problem: You are in a BTC swing trade over the weekend. Crypto trades 24/7 but liquidity drops significantly on weekends — spreads widen, wicks are larger, and flash crashes happen more often (March 2020, May 2021 both hit on weekends). Should you close swing trades before weekends? Should you widen stops? Or is this priced in and irrelevant? Use data to support your answer and give the specific protocol for weekend management of swing positions.", "criteria": ["weekend liquidity lower", "wider wicks risk", "historical crashes on weekends", "widen stops or reduce size", "specific protocol", "data-driven answer", "not close every weekend", "risk-adjusted approach"]},
        {"prompt": "Design a complete swing trading system for altcoins during a BTC uptrend. Include: universe selection (which alts to watch), setup identification criteria, entry triggers, position sizing per trade and total portfolio, stop placement, target setting, maximum simultaneous positions, correlation management, and weekly review process. Be specific enough that a trader could follow this system mechanically.", "criteria": ["universe selection criteria", "setup identification", "entry triggers specific", "position sizing", "stop placement", "target setting", "max positions", "correlation management", "mechanical system"]},
    ],
    "trend_following": [
        {"prompt": "Design a dual EMA trend following system for BTC. Rules: Long when 21 EMA > 50 EMA on the daily, short when 21 EMA < 50 EMA. Entry on the crossover candle close. Stop: 2x ATR(14). Trail: move stop to breakeven after 1.5x ATR in profit, then trail at 2x ATR from highest close. Now stress-test this system: What happens during the 2 months of chop in July-August 2023 when BTC ranged $29K-$31K? How many whipsaws? What is the estimated loss during chop? How do you filter out chop?", "criteria": ["dual ema system clear", "entry on cross", "stop 2x atr", "trail rules specific", "chop will whipsaw", "estimated loss in chop", "filter needed", "adx or range filter"]},
        {"prompt": "Pyramiding: You entered BTC long at $55,000 with a $15,000 position (1x). Price trends to $60,000 and pulls back to the 21 EMA at $58,500. You add 0.5x ($7,500). Price trends to $65,000 and pulls back to 21 EMA at $63,200. You add 0.25x ($3,750). Calculate: total position size, average entry price, total risk if stop is at $61,000, and compare this to if you had entered the full $26,250 at $55,000. Which approach gives better risk-adjusted returns?", "criteria": ["total position $26250", "average entry calculation", "weighted average", "risk at $61000 stop", "compare to full entry", "pyramid reduces initial risk", "adds only to winners", "risk-adjusted comparison"]},
        {"prompt": "The hardest part of trend following is NOT entering — it is staying in. You are long BTC from $48,000. It is now at $72,000 — you are up 50%. The trend is intact: above all EMAs, making higher highs. But you have been in this trade for 63 days. You have watched unrealized profits swing between +35% and +55% multiple times. Every 10% pullback feels like 'the top.' Give 5 specific psychological techniques and 3 mechanical rules that prevent premature exit in a winning trend trade.", "criteria": ["5 psychological techniques", "3 mechanical rules", "dont watch daily", "trail stop decides", "zoom out to weekly", "rules-based only exit", "accept fluctuation", "letting winners run"]},
        {"prompt": "Trend exhaustion signals: BTC has been trending up for 4 months. You are long and profitable. Today you observe: (1) 5-wave Elliott structure potentially complete, (2) RSI bearish divergence on daily, (3) volume declining for 2 weeks, (4) price hit a measured move target, (5) funding at 0.06% for 5 consecutive days. Any single signal is not enough to exit a trend trade. But how many signals together constitute 'preponderance of evidence'? Design a scoring system where you quantify trend exhaustion and define the exact score where you start reducing exposure.", "criteria": ["scoring system", "each signal weighted", "single signal not enough", "preponderance threshold", "start reducing not closing", "5 signals scored", "specific threshold number", "gradual exit on exhaustion"]},
        {"prompt": "Regime detection for trend followers: Trend following works in trending markets and gets destroyed in ranging markets. Design a system that detects the current market regime using exactly 3 indicators. For each indicator, specify: what it measures, the threshold for 'trending' vs 'ranging', and how you combine the three into a single regime signal. Backtest this mentally against 2021 Q4 (trend), 2022 Q2 (crash), and 2023 Q3 (range). Would your regime detector have kept you out of bad trades?", "criteria": ["3 indicators specified", "thresholds defined", "trending vs ranging classification", "combination rule", "2021 q4 trending correct", "2022 q2 crash detection", "2023 q3 range detection", "avoid bad trades in range"]},
    ],
    "mean_reversion": [
        {"prompt": "BTC is at $58,200. Daily RSI: 19 (extreme oversold). Price is 14% below the 50-day MA. Bollinger Bands: price just touched the lower band on the weekly for the first time in 8 months. Funding: -0.04% (shorts paying longs heavily). The last 5 times daily RSI went below 20, BTC bounced 12-28% within 2 weeks. Do you buy? If yes, give exact entry, size, stop, and target. If the stop is hit, what does that mean structurally?", "criteria": ["extreme oversold", "historical bounce data", "multiple confirmations", "specific entry plan", "stop below structure", "if stop hit means regime change", "target based on mean", "size appropriate for reversal trade"]},
        {"prompt": "Mean reversion TRAP: ETH drops 25% in 3 days. RSI hits 15. Everyone says 'oversold bounce.' You buy the dip at $2,800. Price drops another 20% to $2,240. Your RSI-based entry was textbook but the market didn't care. Explain: when does mean reversion FAIL? What are the conditions that make oversold readings meaningless? Give 5 specific scenarios where 'buying the dip' is buying a falling knife, and how to distinguish a mean-reverting dip from a trend-changing crash.", "criteria": ["mean reversion fails in trend change", "oversold can stay oversold", "5 failing scenarios", "falling knife conditions", "how to distinguish", "volume and structure matter", "not just rsi", "trend breaks invalidate mean reversion"]},
        {"prompt": "Bollinger Band mean reversion system: Buy when price closes below the lower 2-standard-deviation band on the daily. Sell when price returns to the 20-day SMA (the middle band). Stop: 1 ATR below entry. Backtest this mentally on BTC for 2023. How many signals? What is the approximate win rate? What is the average R:R? In what market condition does this system print money vs lose money? How do you filter out false signals?", "criteria": ["system rules clear", "2023 signal count estimate", "win rate estimate", "average r:r", "works in ranges", "fails in trends down", "filter method", "specific backtest analysis"]},
        {"prompt": "You trade mean reversion on the 4H timeframe. Your setup: RSI below 25 or above 75. You fade the extreme. Win rate: 62%. Average R:R: 1.3:1. But your biggest losses come from the 38% that don't revert — they trend away from you aggressively. Your average loser is 2.1x your average winner due to these trend moves. How do you fix this asymmetry? Design a stop-loss protocol specifically for mean reversion trades that limits the damage when the trade trends against you.", "criteria": ["asymmetric loss problem", "trend moves destroy mean reversion", "time-based stop", "atr-based hard stop", "reduce size on extreme moves", "add regime filter", "stop protocol specific", "fix the 38% that trend"]},
        {"prompt": "Funding rate mean reversion: BTC funding rate hits +0.12% (extremely positive — longs paying 0.12% every 8 hours). This means leveraged longs are extremely crowded. Historically, when funding exceeds 0.08%, BTC corrects 5-15% within 48-72 hours in 71% of cases. Design the complete trade: do you short spot, short perps (you'd pay funding initially), buy puts, or simply close longs? For each option, calculate the economics including funding costs and compare risk-adjusted returns.", "criteria": ["funding extreme signal", "multiple trade options", "short spot no funding cost", "short perps pay initially", "economics of each", "risk-adjusted comparison", "71% probability", "specific calculation each option"]},
    ],
    "strategy_comparison": [
        {"prompt": "You have backtested two strategies over 2 years of BTC data. Strategy A (trend following): 38% win rate, 3.8:1 R:R, 145 trades, max drawdown 18%, Sharpe 1.4. Strategy B (mean reversion): 67% win rate, 1.2:1 R:R, 312 trades, max drawdown 12%, Sharpe 1.6. Which is 'better'? Trick question — it depends. For each of these trader profiles, recommend one: (1) full-time trader who watches screens, (2) trader with a day job, (3) trader who psychologically cannot handle low win rates, (4) trader in a strong bull trend market.", "criteria": ["depends on trader", "sharpe comparison", "drawdown comparison", "profile 1 mean reversion", "profile 2 trend following", "profile 3 mean reversion", "profile 4 trend following", "no universal best"]},
        {"prompt": "Backtest interpretation: A strategy shows 340% return over 3 years with a 2.1 Sharpe ratio. Impressive. But you dig deeper: 280% of that return came from 3 trades during the Nov 2020 - Apr 2021 bull run. Remove those 3 trades and the strategy returned 21% over 3 years with a 0.4 Sharpe. Is this strategy robust or regime-dependent? How do you distinguish between a strategy that genuinely has edge vs one that got lucky in a specific environment? Give 5 tests for strategy robustness.", "criteria": ["regime dependent", "remove best trades test", "3 trades dominate is bad", "not robust", "5 robustness tests", "out of sample testing", "monte carlo", "parameter sensitivity", "different market conditions"]},
        {"prompt": "Market regime detection and strategy switching: Bull trends favor trend following. Ranges favor mean reversion. Crashes favor being flat/hedged. You have all three strategies available. Design the REGIME DETECTION SYSTEM that tells you which strategy to deploy: the 3 indicators you measure, the thresholds for each regime classification, and the TRANSITION RULES (you cannot switch every day — that causes whipsaws). How long must a regime signal persist before you switch?", "criteria": ["3 indicators for regime", "thresholds defined", "transition rules", "minimum persistence time", "bull = trend following", "range = mean reversion", "crash = flat or hedged", "switching whipsaw prevention"]},
        {"prompt": "You want to combine two strategies into a portfolio. Strategy A (momentum) has 0.35 correlation with Strategy B (mean reversion). When A is losing (choppy markets), B tends to be winning (range trades). Calculate: if each strategy alone has a Sharpe of 1.3, what is the combined portfolio Sharpe with 0.35 correlation? Explain why strategy diversification can be more powerful than asset diversification. What is the optimal allocation between A and B?", "criteria": ["combined sharpe higher", "correlation benefit formula", "diversification through strategy", "more powerful than asset diversification", "uncorrelated returns", "optimal allocation calculation", "rebalancing rules", "portfolio sharpe estimation"]},
        {"prompt": "A trader shows you their results: 14 months profitable, growing account from $20K to $89K. They scalp meme coins on 1-minute charts during US market hours. Win rate: 71%. But you notice: they have no losing MONTHS. Not a single one. What does this tell you? Explain why 14 consecutive profitable months with high returns is actually a RED FLAG not a green flag. What questions would you ask to determine if this track record is sustainable? Calculate the probability of 14 consecutive winning months at realistic parameters.", "criteria": ["too good to be true", "no losing months unrealistic", "survivorship bias", "risk not captured", "blow-up risk hidden", "questions to ask", "probability calculation", "martingale or hidden risk"]},
    ],
}

def train_skill(skill_name):
    exercises = ALL_EXERCISES[skill_name]
    ex = random.choice(exercises)
    print(f"\n[{skill_name.upper()}] {ex['prompt'][:80]}...")
    response = ask(ex["prompt"])
    if not response:
        print("  No response")
        return
    score = score_response(response, ex["criteria"])
    update_score(skill_name, score)
    print(f"  Score: {score}/100 | Level: {SKILL_SCORES[skill_name]['level']}%")
    print(f"  Response: {response[:120]}...")
    if score >= 55:
        with open(f"{OUTPUT_DIR}/high_quality.jsonl", "a") as f:
            f.write(json.dumps({"instruction": ex["prompt"][:500], "output": response}) + "\n")
        print(f"  ★ Saved")

def main():
    print("=" * 60)
    print("PHASE 4 — STRATEGY ATLAS TRAINING")
    print("Teaching Atlas TRADE SETUP BUILDING & EVALUATION")
    print("9 Skills | 45 Exercises | Target: ALL at 100%")
    print("=" * 60)
    load_scores()
    print_status()
    cycle = 0
    skills = list(ALL_EXERCISES.keys())
    while True:
        try:
            cycle += 1
            weakest = min(SKILL_SCORES.items(), key=lambda x: x[1]["level"])
            if random.random() < 0.7:
                skill = weakest[0]
                print(f"\n[Cycle {cycle}] Training weakest: {skill} ({weakest[1]['level']}%)")
            else:
                skill = random.choice(skills)
                print(f"\n[Cycle {cycle}] Random: {skill}")
            train_skill(skill)
            if cycle % 5 == 0: print_status()
            if get_overall() >= 100:
                print("\n🎯 PHASE 4 COMPLETE — STRATEGY ATLAS AT 100%!")
                print_status()
                break
            delay = random.randint(60, 120)
            print(f"  Next in {delay}s...")
            time.sleep(delay)
        except KeyboardInterrupt:
            print("\nPaused."); print_status(); break
        except Exception as e:
            print(f"Error: {e}"); time.sleep(60)

if __name__ == "__main__":
    main()
