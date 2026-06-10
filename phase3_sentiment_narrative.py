"""
PHASE 3 — SENTIMENT & NARRATIVE ATLAS TRAINING
================================================
Goal: Understand crowd psychology and market narratives.

7 Core Skills:
1. Narrative Detection — identifying emerging narratives before mainstream
2. Trend Detection — spotting when a narrative gains traction vs fades
3. Social Sentiment — reading Fear & Greed extremes, crowd reversal signals
4. News Impact — evaluating which news moves markets vs noise
5. Meme Coin Cycles — lifecycle of meme coins, entry/exit, survival rates
6. Influencer Analysis — how influencer calls work economically
7. Market Hype Recognition — identifying euphoria/despair, contrarian signals

Target: All skills at 100%
"""
import json, time, random, requests, os
from datetime import datetime

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "surge-atlas-v2"
OUTPUT_DIR = "/var/www/aitrading/ai-engine/atlas_org/training/trading_org"
SCORES_FILE = "/var/www/aitrading/ai-engine/atlas_org/training/trading_org/phase3_scores.json"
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
    if any(w in r for w in ['narrative', 'sentiment', 'crowd', 'hype', 'fear', 'greed']): score += 5
    if any(w in r for w in ['example', 'scenario', 'in practice', 'historically']): score += 10
    for c in criteria:
        if c.lower() in r: score += min(8, 50 // max(len(criteria), 1))
    return min(100, score)

SKILL_SCORES = {
    "narrative_detection": {"total_tests": 0, "total_score": 0, "level": 0},
    "trend_detection": {"total_tests": 0, "total_score": 0, "level": 0},
    "social_sentiment": {"total_tests": 0, "total_score": 0, "level": 0},
    "news_impact": {"total_tests": 0, "total_score": 0, "level": 0},
    "meme_coin_cycles": {"total_tests": 0, "total_score": 0, "level": 0},
    "influencer_analysis": {"total_tests": 0, "total_score": 0, "level": 0},
    "market_hype_recognition": {"total_tests": 0, "total_score": 0, "level": 0},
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
    print(f"SENTIMENT & NARRATIVE ATLAS — PHASE 3 STATUS")
    print(f"{'='*55}")
    for skill, d in SKILL_SCORES.items():
        bar = '█' * (d['level'] // 5) + '░' * (20 - d['level'] // 5)
        print(f"  {skill:<25} [{bar}] {d['level']:>3}% ({d['total_tests']} tests)")
    print(f"  {'─'*53}")
    print(f"  {'OVERALL LEVEL':<25} {get_overall():>3}% | Target: 100%")

ALL_EXERCISES = {
    "narrative_detection": [
        {"prompt": "It is January 2024. You notice 3 small AI-focused tokens (FET, RNDR, TAO) have all gained 40-80% in 2 weeks while BTC is flat. AI narrative mentions on Crypto Twitter went from 200/day to 2,400/day. ETH gas for AI-related contract deployments tripled. But mainstream media hasn't covered it yet. Is this an emerging narrative worth trading? What stage is it in? What is your specific action plan — entries, position sizes, and exit triggers for when the narrative peaks?", "criteria": ["early stage narrative", "social volume spike", "on-chain confirmation", "mainstream hasn't arrived", "specific entry plan", "position sizes", "exit when mainstream covers", "narrative lifecycle"]},
        {"prompt": "You are tracking 5 potential narratives simultaneously: RWA tokenization, Bitcoin L2s, DePIN, Telegram bots, and restaking. Each has different signals. RWA has BlackRock filing but no token pumps yet. Bitcoin L2s have dev activity but no users. DePIN has growing revenue but low social buzz. Telegram bots peaked 2 weeks ago and are fading. Restaking has extreme social buzz and TVL growth. Rank these by stage and tradability. Which do you allocate to and why?", "criteria": ["rank by stage", "rwa early institutional", "btc l2 too early", "depin growing quietly", "telegram bots fading avoid", "restaking hot but maybe late", "specific allocations", "different stages different strategies"]},
        {"prompt": "The DeFi Summer narrative of 2020 followed a specific pattern: innovation (Compound governance token) → social proof (yield farming gains) → FOMO (food tokens) → peak (unsustainable APYs) → collapse (rug pulls). Map this same lifecycle pattern to the NFT mania of 2021-2022. At what point in each cycle was the maximum profit opportunity vs maximum risk? How do you identify which stage a narrative is in RIGHT NOW?", "criteria": ["lifecycle mapping", "innovation phase", "social proof phase", "fomo phase", "peak signals", "collapse signals", "max profit early-mid", "max risk late stage", "real-time identification"]},
        {"prompt": "A new narrative is forming around 'AI agents that trade crypto autonomously.' Three tokens launched this week claiming AI trading capabilities. Combined market cap went from $0 to $800M in 5 days. Crypto Twitter influencers are calling it 'the next DeFi Summer.' But you check GitHub and find 2 of the 3 projects have no actual AI code — just wrappers around GPT APIs. The third has legitimate ML models. How do you trade this? Do you buy the hype knowing most are fake, or only buy the legitimate one?", "criteria": ["fundamental analysis matters", "hype trades differently than value", "short-term hype long-term fundamentals", "fake projects pump harder short term", "legitimate project survives", "position sizing by conviction", "exit timeline different", "due diligence required"]},
        {"prompt": "You correctly identified the 'Solana ecosystem' narrative in October 2023 when SOL was at $24. You bought SOL, JTO, and BONK. SOL is now at $180, JTO 5x'd, BONK 20x'd. The narrative has been running for 5 months. Everyone on CT is bullish Solana. Your barber asked you about Solana. Three new Solana meme coins launch every hour. Is this narrative exhausted? What are the 5 specific signals that a narrative has peaked? When exactly do you start selling?", "criteria": ["barber indicator", "mainstream adoption signals peak", "new low quality entries", "social volume extreme", "diminishing returns on new tokens", "5 specific peak signals", "systematic exit plan", "sell into strength not weakness"]},
    ],
    "trend_detection": [
        {"prompt": "You are monitoring the 'restaking' narrative. Here is the data over 4 weeks: Week 1: social mentions 500/day, TVL $2B, 3 new protocols. Week 2: mentions 1,200/day, TVL $4.5B, 7 new protocols. Week 3: mentions 3,800/day, TVL $8B, 15 new protocols. Week 4: mentions 3,600/day, TVL $9.2B, 22 new protocols. Analyze this data. Is the narrative accelerating, peaking, or decelerating? What specific metrics tell you the inflection point?", "criteria": ["social mentions decelerating", "tvl growth slowing", "too many new protocols diluting", "week 3 to 4 shows peak", "mentions declined slightly", "tvl growth rate dropped", "quality declining quantity rising", "inflection point identification"]},
        {"prompt": "Developer activity on GitHub for 'zero knowledge' repositories: Jan: 450 commits, Feb: 520 commits, Mar: 680 commits, Apr: 890 commits, May: 1,240 commits. Token prices for ZK projects (ZK, MINA, ALEO): all down 30-50% from highs. Social sentiment is bearish on ZK. But dev activity is parabolic. What does this divergence mean? Is this a buy signal? What is the typical lag between developer activity spikes and token price appreciation?", "criteria": ["dev activity leads price", "3-6 month lag typical", "divergence is buy signal", "smart money follows devs", "sentiment will flip", "accumulation opportunity", "specific lag timeframe", "historical examples"]},
        {"prompt": "Three signals are conflicting: (1) Google Trends for 'bitcoin' is declining, (2) on-chain accumulation by whales is at 2-year highs, (3) social media sentiment is neutral/slightly bearish. Price is flat. Which signal do you trust most and why? Rank these three data sources by predictive power for a 30-day price forecast. Provide historical evidence for your ranking.", "criteria": ["on-chain most reliable", "google trends lagging indicator", "social sentiment contrarian", "whale accumulation leads price", "ranking with evidence", "30 day forecast", "historical accuracy rates", "weight each signal"]},
        {"prompt": "You built a narrative strength index that combines: social volume (30% weight), TVL growth (25%), developer commits (20%), new wallet growth (15%), influencer coverage (10%). The index reads 82/100 for the 'AI tokens' narrative and 34/100 for 'gaming tokens.' But last month, AI was at 91 and gaming was at 28. AI is declining from high levels while gaming is slowly rising from low levels. Which do you buy? Explain the difference between absolute level and rate of change in narrative strength.", "criteria": ["rate of change matters more", "gaming improving buy early", "ai declining sell signal", "absolute vs derivative", "momentum of narrative", "buy acceleration sell deceleration", "gaming early stage", "ai late stage"]},
        {"prompt": "A new token category called 'DeSci' (decentralized science) has appeared. Total market cap: $200M across 8 tokens. Daily social mentions: 150. No mainstream coverage. TVL: $45M. Developer activity: 12 active repos, mostly new. Compare these early-stage metrics to where DeFi was in March 2020, NFTs were in January 2021, and AI tokens were in September 2023. Is DeSci at the same stage those narratives were before their explosions? What is the probability this becomes a major narrative vs dies?", "criteria": ["compare to early stages", "defi march 2020 similar", "not all early narratives succeed", "success rate of new narratives", "what differentiates survivors", "probability assessment", "risk sizing for early narrative", "specific comparison metrics"]},
    ],
    "social_sentiment": [
        {"prompt": "The Crypto Fear & Greed Index has been at 'Extreme Fear' (below 15) for 8 consecutive days. BTC is down 35% from its high. Everyone on CT is posting capitulation memes. Funding rates are deeply negative (-0.05%). Open interest dropped 40%. The last 3 times Fear & Greed stayed below 15 for a week, BTC rallied 40-80% in the following 2 months. Do you buy now? How much? What if it goes lower? Give a specific deployment plan with 3 tranches.", "criteria": ["extreme fear is buy signal", "historical precedent", "3 tranches plan", "specific amounts", "what if lower scenario", "not all at once", "contrarian thinking", "risk management still applies"]},
        {"prompt": "Crypto Twitter is euphoric. Every other post is '$100K BTC by Friday.' Influencers are posting Lamborghini photos. Fear & Greed is at 92. Funding rates are 0.12% (extremely high). A new meme coin just hit $1B market cap in 2 days. Your portfolio is up 85%. Your conviction says 'higher' but every contrarian indicator says 'top.' What do you do? Be specific — percentages to sell, what to keep, and what would make you sell everything.", "criteria": ["start taking profit", "not sell everything", "specific percentages", "funding extreme warning", "euphoria precedes crash", "contrarian indicators", "keep core position", "sell signal criteria"]},
        {"prompt": "You are analyzing CT sentiment but realize 70% of accounts are bots, paid promoters, or people talking their book. How do you filter signal from noise on social media? Name 5 specific metrics or methods that give REAL sentiment data vs manipulated sentiment. For each method, explain its accuracy rate and limitations.", "criteria": ["filter bots", "weighted sentiment by account quality", "on-chain validates social", "funding rate as real sentiment", "options put/call ratio", "5 specific methods", "accuracy rates", "limitations of each"]},
        {"prompt": "BTC just dropped 15% in 24 hours. Your timeline is split: 50% saying 'buy the dip' and 50% saying 'this is the start of the bear market.' When sentiment is split 50/50, what does that tell you? Compare this to situations where sentiment is 90/10 in either direction. Which is more actionable? Design a framework for trading based on sentiment CONSENSUS LEVEL, not just direction.", "criteria": ["split sentiment means uncertainty", "90/10 is contrarian signal", "50/50 means wait", "consensus level framework", "extreme consensus actionable", "mixed signals reduce", "direction vs conviction", "specific thresholds"]},
        {"prompt": "Long/short ratio on Binance shows 78% of retail traders are long BTC. Historically, when retail long ratio exceeds 75%, price drops within 48 hours 68% of the time. But this time BTC is in a confirmed uptrend above all EMAs with strong fundamentals. Do you fade retail or join them? When is 'retail is always wrong' actually wrong? Give 3 scenarios where high retail longs does NOT predict a dump.", "criteria": ["retail usually wrong", "but not always", "trend context matters", "uptrend retail can be right", "early bull market exception", "breakout continuation exception", "3 specific scenarios", "data-driven not dogmatic"]},
    ],
    "news_impact": [
        {"prompt": "Three headlines hit simultaneously: (1) 'SEC approves spot Bitcoin ETF' — already leaked 2 days ago and price pumped 8%, (2) 'Major exchange hacked for $200M' — breaking news, not priced in, (3) 'CPI comes in at 3.1% vs 3.3% expected' — scheduled release. Rank these by likely market impact in the next 1 hour, 24 hours, and 1 week. Explain 'buy the rumor sell the news' and 'priced in' for each.", "criteria": ["etf already priced in", "sell the news likely", "hack not priced in negative", "cpi better than expected positive", "different timeframes", "buy rumor sell news", "priced in concept", "ranking with reasoning"]},
        {"prompt": "FOMC announces rates unchanged (as expected). BTC initially pumps 2% in 5 minutes, then dumps 5% in the next hour. Explain what happened. Why does the market often move OPPOSITE to the logical direction after scheduled events? What is the mechanism of 'sell the news' even when the news is good? How should you position BEFORE a scheduled event?", "criteria": ["uncertainty removal", "sell the news mechanism", "pre-positioned traders exit", "expected outcome no surprise", "volatility crush after event", "position before not during", "reduce size into events", "market mechanics"]},
        {"prompt": "A prominent US senator introduces a bill to 'ban self-custody of cryptocurrency.' Crypto Twitter panics. BTC drops 8% in 2 hours. But you know that: (A) bills take 12-18 months to pass, (B) this same senator introduced a similar bill in 2022 that died in committee, (C) 67 votes needed in Senate which is unrealistic. Is this a buying opportunity or a real threat? How do you evaluate regulatory FUD systematically?", "criteria": ["evaluate probability of passing", "historical precedent", "timeline matters", "initial reaction overdone", "buying opportunity likely", "systematic framework", "political analysis", "fud vs real threat"]},
        {"prompt": "You track a news impact database. Over 200 events, your data shows: CPI surprises move BTC 3.2% avg, FOMC surprises move BTC 4.1% avg, exchange hacks move BTC -2.8% avg for 48hrs then reverse, regulatory FUD moves BTC -6.1% avg but recovers 80% within 2 weeks, whale wallet moves create 1.5% fake panic. Using this database, a CPI print just came in 0.3% below expectations. What is your trade? Entry, stop, target, and position size.", "criteria": ["use historical data", "3.2% expected move", "specific entry", "specific stop", "specific target", "position size calculation", "probability-based trading", "data-driven decision"]},
        {"prompt": "China 'bans crypto' for the 14th time. CT posts the meme. BTC drops 3%. But this time the ban includes specific enforcement mechanisms: exchange apps removed from app stores, mining equipment seizures, and bank account freezes for P2P traders. Is this time different? How do you distinguish between 'same old FUD' and 'genuinely new negative development'? Give 5 criteria for evaluating if repeated news has new substance.", "criteria": ["evaluate new enforcement details", "implementation vs announcement", "5 criteria for substance", "this time has teeth", "specific mechanisms matter", "compare to previous bans", "gradual not binary", "assess real impact"]},
    ],
    "meme_coin_cycles": [
        {"prompt": "A new meme coin launches on Solana. In 6 hours: $50M market cap, 12,000 holders, 8 CT influencers posted about it, liquidity is $2M, top 10 wallets hold 35%. You are considering a $2,000 position. Walk through the COMPLETE analysis: what are the green flags, red flags, your entry size, stop loss strategy (or lack thereof), and your exit plan including exact market cap targets where you sell portions.", "criteria": ["top wallet concentration red flag", "liquidity ratio matters", "influencer involvement is exit liquidity warning", "specific entry size small", "no traditional stop loss", "exit at market cap targets", "sell in tranches", "accept total loss possible"]},
        {"prompt": "You bought a meme coin at $5M market cap. It ran to $200M in 3 days. You are up 40x. You sold 50% at 10x and 25% at 25x. You still hold 25% of original position. The coin is now correcting — dropped from $200M to $120M. CT is saying 'dead coin' but holders are still 45,000 and growing. Diamond hands or take profit on the last 25%? What specific metrics determine if a meme coin is DYING vs CONSOLIDATING?", "criteria": ["holder count still growing", "consolidation not death", "volume analysis", "social mentions trend", "specific metrics for dying vs consolidating", "already took massive profit", "house money", "let it ride with trailing mental stop"]},
        {"prompt": "Explain why 95% of meme coins go to zero. Be specific with the mechanics: insider allocations, coordinated launches, influencer payment structures, liquidity removal, and holder psychology. Then explain the 5% that survive (DOGE, SHIB, PEPE, WIF, BONK) — what did they have that the rest did not? What are the 3 things that separate a meme coin that lasts from one that dies in 72 hours?", "criteria": ["insider allocation mechanics", "paid influencer structure", "liquidity rug mechanics", "holder psychology", "survivors have community", "lindy effect", "organic vs manufactured", "3 survival criteria"]},
        {"prompt": "The meme coin supercycle theory: In every bull market, meme coins outperform everything else by 10-100x. But timing is everything. Using data from 2021 (DOGE, SHIB) and 2023-2024 (BONK, WIF, PEPE), identify WHEN in the cycle meme coins explode. What BTC price action, funding rates, and market conditions preceded each meme supercycle? Build a 'meme season indicator' with 5 specific metrics.", "criteria": ["btc consolidating after rally", "retail enters after btc pumps", "funding high everywhere", "speculation peak", "5 specific metrics", "timing relative to btc", "meme season indicator", "historical patterns"]},
        {"prompt": "You have $10,000 allocated for meme coin trading this cycle. Design a complete portfolio strategy: how many coins, max per position, entry criteria, exit criteria, expected win rate, expected average winner vs loser, and projected portfolio outcome. Be realistic — most will go to zero. How do you size so that 1-2 big winners cover all the losses?", "criteria": ["many small bets", "max 5-10% per coin", "expect 80% losers", "1-2 winners cover all", "asymmetric payoff", "specific entry criteria", "exit rules", "portfolio math"]},
    ],
    "influencer_analysis": [
        {"prompt": "A CT influencer with 500K followers posts 'Loading up on $XYZ at $0.05 - easy 50x from here. NFA.' You check and find: the token launched 4 days ago, the influencer's wallet received 2% of supply 6 days ago (before launch), three other influencers posted about it in the last hour, and volume spiked 800% since the posts. Explain the EXACT economic mechanics of what is happening. Who profits, who loses, and where does the money come from?", "criteria": ["influencer got tokens pre-launch", "coordinated pump", "followers are exit liquidity", "money comes from buyers", "influencer sells into volume", "800% volume is followers buying", "economic mechanics clear", "who profits who loses"]},
        {"prompt": "Not all influencer calls are scams. Some influencers have genuine track records. Design a scoring system to evaluate an influencer's call quality. Include: historical accuracy rate, whether they show entries AND exits, timing of their calls vs price moves, transparency of holdings, and whether they take paid promotions. Score the following hypothetical influencer: 60% win rate, always shows entries but rarely shows exits, usually posts after 15% pump, takes 'educational sponsorships', 200K followers.", "criteria": ["scoring system", "win rate matters", "entry and exit transparency", "timing suspicious if after pump", "paid promotions red flag", "score the example", "below average rating", "specific criteria weighted"]},
        {"prompt": "An influencer correctly called the bottom of the bear market, the BTC ETF pump, the SOL recovery, and the AI narrative. They now have 1M followers and incredible credibility. They are calling for $200K BTC by end of year. But their latest calls on smaller tokens have a 30% hit rate. Explain the phenomenon of 'influencer accuracy decay' — why do previously correct influencers become worse over time? What changes when they get famous?", "criteria": ["survivorship bias initially", "incentives change with fame", "paid promotions corrupt", "audience size attracts scams", "early calls are genuine", "later calls monetized", "accuracy decay mechanism", "fame changes behavior"]},
        {"prompt": "You notice a pattern: every time Influencer A posts about a token, it pumps 20-40% in 2 hours then dumps back to starting price within 24 hours. This has happened 8 times. Can you profitably trade this pattern? Design the exact strategy: when to enter after the post, position size, take-profit targets, stop loss, and the risks. Is this front-running, back-running, or just trading the pattern?", "criteria": ["trade the pattern", "enter within minutes of post", "exit within hours", "tight take profit 10-20%", "risk of pattern breaking", "not front-running", "back-running the pump", "specific strategy with risk"]},
        {"prompt": "Crypto YouTube influencer posts a 45-minute 'analysis' video titled 'THIS ALTCOIN WILL 100X — DON'T MISS IT.' Break down the typical manipulation playbook in YouTube crypto: thumbnail psychology, title optimization for FOMO, video structure (hook → fake analysis → call to action → affiliate link), and the economic model. How much does a typical paid YouTube crypto promotion cost, and what ROI does the token team expect? How should a viewer evaluate if the 'analysis' has any substance?", "criteria": ["paid promotion typical", "costs $5k-50k per video", "token team expects roi from volume", "thumbnail psychology", "fake analysis structure", "affiliate links", "how to evaluate substance", "economic model of promotions"]},
    ],
    "market_hype_recognition": [
        {"prompt": "It is November 2021. BTC just hit $69,000. New crypto accounts are being created at 500K/day. Your Uber driver told you about Dogecoin. SNL had a crypto sketch. The phrase 'this time is different' appears 3x more than any previous cycle. NFTs of rocks are selling for $1M. Funding rates are 0.15%. You are up 400% on your portfolio. List the 10 specific euphoria signals present here and explain why EACH ONE individually indicates a top. What is your sell plan?", "criteria": ["mainstream media saturation", "retail flood", "funding extreme", "absurd valuations", "this time is different", "uber driver indicator", "10 signals listed", "specific sell plan"]},
        {"prompt": "It is November 2022. FTX just collapsed. BTC is at $15,500. Nobody wants to talk about crypto. CT engagement is down 80%. Your friends who entered in 2021 say 'crypto is dead.' CoinDesk is laying off staff. VCs are writing off crypto investments. You have cash on the sidelines. List the 10 specific despair signals present and explain why EACH ONE indicates a bottom. What is your buy plan?", "criteria": ["mainstream declares death", "social engagement collapse", "industry layoffs", "friend capitulation", "10 signals listed", "contrarian buy signals", "specific buy plan", "extreme fear equals opportunity"]},
        {"prompt": "You have identified that you are currently in a 'mid-cycle euphoria' — not the final blow-off top, but an intermediate peak before a correction and then the real top. BTC went from $40K to $73K quickly. Funding is elevated but not extreme (0.04%). Social is bullish but not manic. Mainstream media is covering it but not obsessively. How do you differentiate MID-CYCLE euphoria from FINAL TOP euphoria? Give 5 specific metrics with threshold values for each.", "criteria": ["mid-cycle vs final top", "funding levels different", "social intensity different", "mainstream coverage levels", "5 metrics with thresholds", "specific numbers", "duration of euphoria matters", "correction before final top"]},
        {"prompt": "Contrarian investing sounds simple: buy when others are fearful, sell when others are greedy. But timing contrarian trades is extremely difficult. Many 'fearful' moments get MORE fearful. Many 'greedy' moments get MORE greedy. How do you know when fear/greed has reached the MAXIMUM? Give 3 specific examples from crypto history where contrarian timing worked perfectly and 2 examples where being contrarian too early was painful.", "criteria": ["maximum fear examples", "maximum greed examples", "too early is painful", "specific historical examples", "timing mechanisms", "3 good examples", "2 bad examples", "early contrarian risk"]},
        {"prompt": "Build a 'Market Hype Index' with exactly 7 components. For each component: name it, explain what data source feeds it, give the scale (0-100), and define what readings indicate buy/sell/hold. Then backtest your index mentally against 3 major market events: the 2021 top, the 2022 bottom, and the 2024 ETF rally. Would your index have given correct signals?", "criteria": ["7 components", "data sources", "0-100 scale each", "buy sell hold thresholds", "2021 top test", "2022 bottom test", "2024 etf test", "backtested mentally"]},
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
    print("PHASE 3 — SENTIMENT & NARRATIVE ATLAS TRAINING")
    print("Teaching Atlas CROWD PSYCHOLOGY & NARRATIVES")
    print("7 Skills | 35 Exercises | Target: ALL at 100%")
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
                print("\n🎯 PHASE 3 COMPLETE — SENTIMENT & NARRATIVE AT 100%!")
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
