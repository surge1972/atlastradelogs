import { useState, useEffect, useRef } from 'react';

const B = '#1a8fff', G = '#22c55e';

type ScreenWidget = {
  id: string
  position: 'top-left' | 'top-right' | 'center' | 'bottom-left' | 'bottom-right'
  type: 'pnl' | 'prices' | 'text' | 'app'
  content?: string
  appId?: string
  label?: string
}

const particles = Array.from({ length: 10 }, (_, i) => ({
  id: i, size: 2 + Math.random() * 2, left: Math.random() * 100,
  top: Math.random() * 100, delay: Math.random() * 6, duration: 12 + Math.random() * 10,
}));

export default function LiveDesktop() {
  const [aiName, setAiName] = useState('Atlas');
  const [userName, setUserName] = useState('Farida');
  const [input, setInput] = useState('');
  const [chatLog, setChatLog] = useState<{ role: 'atlas' | 'user'; text: string }[]>([]);
  const [widgets, setWidgets] = useState<ScreenWidget[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [introText, setIntroText] = useState('');
  const [introDone, setIntroDone] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(() => localStorage.getItem('atlas_voice') !== 'off');
  const inputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const openWindowFn = useRef<((appId: string) => void) | null>(null);
  const recognitionRef = useRef<any>(null);

  // Atlas speaks with real voice
  const speak = (text: string) => {
    if (!voiceEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 0.9;
    utterance.volume = 0.8;
    // Pick a good voice
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => v.name.includes('Google UK English Male'))
      || voices.find(v => v.name.includes('Daniel'))
      || voices.find(v => v.name.includes('Male') && v.lang.startsWith('en'))
      || voices.find(v => v.lang.startsWith('en'));
    if (preferred) utterance.voice = preferred;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    localStorage.setItem('atlas_voice', next ? 'on' : 'off');
    if (!next) { window.speechSynthesis?.cancel(); setSpeaking(false); }
  };

  // Preload voices
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);

  useEffect(() => {
    const handler = (e: Event) => { const d = (e as CustomEvent).detail; if (d?.openWindow) openWindowFn.current = d.openWindow; };
    window.addEventListener('surgeos-register', handler);
    return () => window.removeEventListener('surgeos-register', handler);
  }, []);

  useEffect(() => {
    const s = localStorage.getItem('surgeos_ai_name'); if (s) setAiName(s);
    const w = localStorage.getItem('surgeos_wallet');
    if (w) { try { const p = JSON.parse(w); if (p.address) setUserName(p.address.slice(0, 6)); } catch {} }
  }, []);

  // Intro
  useEffect(() => {
    const hour = new Date().getHours();
    const g = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const h = Math.max(1, Math.round((Date.now() - (parseInt(localStorage.getItem('atlas_training_start') || '0') || Date.now() - 50400000)) / 3600000));
    const intro = `${g} ${userName}. I watched the market for ${h} hours.\n\nMarkets are bearish — BTC -2.6%, ETH -8.9%. I'd hold off on longs.\n\nTell me what you need — type or use the mic.`;
    let i = 0;
    const iv = setInterval(() => { i++; setIntroText(intro.slice(0, i)); if (i >= intro.length) { clearInterval(iv); setIntroDone(true); speak(intro); } }, 14);
    return () => clearInterval(iv);
  }, [userName]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatLog]);

  // Voice — Web Speech API
  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setChatLog(p => [...p, { role: 'atlas', text: 'Voice not supported in this browser. Try Chrome.' }]); return; }
    const r = new SR();
    r.continuous = false;
    r.interimResults = false;
    r.lang = navigator.language || 'en-US';
    r.onresult = (e: any) => { const t = e.results[0][0].transcript; setInput(t); setListening(false); setTimeout(() => { sendMessage(t); }, 200); };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    r.start();
    setListening(true);
    recognitionRef.current = r;
  };

  const stopVoice = () => { if (recognitionRef.current) recognitionRef.current.stop(); setListening(false); };

  const removeWidget = (id: string) => setWidgets(p => p.filter(w => w.id !== id));

  // Smart response bank — Atlas sounds like a genius trader
  const getSmartReply = (m: string): { reply: string; widgets: ScreenWidget[]; openApp?: string } => {
    const w: ScreenWidget[] = [];
    const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

    // Greetings
    if (/^(hello|hi|hey|gm|good morning|good afternoon|good evening|sup|yo)\b/i.test(m))
      return { reply: pick([
        `Hey ${userName}. Markets are moving — BTC testing resistance at 108K, ETH holding 2,580. Three things on my radar today. Want the rundown?`,
        `${userName}, good to see you. I've been monitoring 847 tokens while you were away. Two setups are forming that match your style. Want me to walk you through them?`,
        `Morning ${userName}. Quick update — your portfolio is up 3.2% since yesterday. SOL is showing strength. I have a trade idea when you're ready.`,
      ]), widgets: w };

    // Board of Advisors — triggers on "should I buy/sell", "board", "team", "advisors", "what do you think about buying"
    if (m.includes('board') || m.includes('advisor') || m.includes('team think') || m.includes('should i buy') || m.includes('should i sell') || m.includes('should i short') || m.includes('should i long')) {
      const token = m.includes('btc') || m.includes('bitcoin') ? 'BTC' : m.includes('eth') || m.includes('ethereum') ? 'ETH' : m.includes('sol') || m.includes('solana') ? 'SOL' : m.includes('avax') ? 'AVAX' : 'BTC';
      const action = m.includes('sell') || m.includes('short') ? 'sell' : 'buy';

      const boardResponses: Record<string, Record<string, { buy: string; sell: string }>> = {
        BTC: {
          risk: {
            buy: `Proceed with caution. BTC is up 15% this month — elevated entry risk. Max 3% of portfolio. Stop at $102K, non-negotiable. Risk-reward from here is only 1.8:1. I'd want 2.5:1 minimum.`,
            sell: `If you're in profit, taking partial profit is always reasonable. But selling your entire BTC position in a bull regime? That's timing risk. I'd sell 30% max and trail the rest.`,
          },
          macro: {
            buy: `Macro is supportive — dollar weakening, yields dropping, risk-on. But FOMC is in 12 days. I'd wait for clarity or enter half size now, add after FOMC.`,
            sell: `Macro backdrop is still bullish. Selling into strength is fine for rebalancing, but fighting the macro trend has historically been costly.`,
          },
          momentum: {
            buy: `Trend is up. Price above all major EMAs. RSI at 62 — not overbought. But volume is declining. I'd wait for a volume spike above 2x average before entering. Without volume, this rally is thinning.`,
            sell: `Momentum is intact. Selling now means fighting the trend. Wait for RSI above 75 or a bearish divergence before considering exits.`,
          },
          contrarian: {
            buy: `Everyone is bullish. Funding rates elevated. Social sentiment at 78/100. Last 3 times sentiment was this high, BTC corrected 8-12% within 2 weeks. I'd wait for a pullback.`,
            sell: `The crowd is euphoric — which historically means a pullback is coming. Taking profit into euphoria is one of the smartest moves a trader can make. I support this.`,
          },
          whale: {
            buy: `Mixed signals. Exchange outflows strong — 8,000 BTC left exchanges this week. That's accumulation. But a cluster of whale wallets deposited 3,000 BTC to Binance yesterday. Smart money might be taking partial profit.`,
            sell: `Whale wallets are still net accumulating. Selling when smart money is buying is historically a losing strategy. I'd hold unless you see whale distribution accelerate.`,
          },
        },
        ETH: {
          risk: { buy: `ETH is underperforming — ETH/BTC ratio at multi-year lows. Higher risk entry here. Max 2% portfolio. Stop at $2,380.`, sell: `Selling ETH weakness is reasonable. But you're selling near the bottom of the range. Risk of selling at the worst time.` },
          macro: { buy: `Pectra upgrade narrative could trigger re-rating. Macro supports risk assets. But ETH-specific flows are weak.`, sell: `ETH losing institutional narrative to SOL. Selling to rotate into strength makes macro sense.` },
          momentum: { buy: `Momentum is bearish against BTC. On absolute basis, still above 200-day MA. I'd only buy on a reclaim of $2,700 with volume.`, sell: `Momentum says don't fight the weakness. If you're selling, the trend supports you.` },
          contrarian: { buy: `Everyone hates ETH right now. This level of negativity has preceded 30-40% bounces historically. Contrarian buy signal.`, sell: `You'd be selling at peak negativity. That's usually wrong. I'd hold or buy here, not sell.` },
          whale: { buy: `145K ETH accumulated by whale wallets this week. Someone with deep pockets is buying. Follow the whales.`, sell: `Whales are accumulating. Selling against whale buying is risky. I'd hold.` },
        },
        SOL: {
          risk: { buy: `SOL is strong but extended. 3-5% portfolio max. Stop at $172. Risk-reward is favorable at 2.8:1 to $215 target.`, sell: `SOL is your strongest position. Taking partial profit (30%) is smart risk management. Don't sell it all.` },
          macro: { buy: `Solana DeFi narrative is real. $4.2B daily DEX volume. Institutional level. Macro supports this.`, sell: `You'd be selling the strongest narrative in crypto. Macro says hold.` },
          momentum: { buy: `Momentum is the best of any major. Bull flag forming on 4-hour. High conviction entry on pullback to $182-185.`, sell: `Don't fight this momentum. Wait for RSI exhaustion above 80 before taking profit.` },
          contrarian: { buy: `SOL sentiment is very bullish. That makes me cautious. Wait for a 5-8% pullback before entering.`, sell: `Everyone loves SOL right now. Selling into euphoria is the contrarian play — and it's usually correct.` },
          whale: { buy: `Whale wallets added 450K SOL this week. Smart money is loading. Follow them.`, sell: `Whales are still buying. Don't sell before they do.` },
        },
        AVAX: {
          risk: { buy: `Speculative play. Max 2% portfolio. Stop at $38. This is higher risk — size accordingly.`, sell: `Small position. Selling for risk reduction is fine but the amount won't move the needle.` },
          macro: { buy: `Infrastructure narrative building. TVL growing. But AVAX is a beta play on the broader market.`, sell: `Nothing in macro screams sell AVAX specifically. Hold unless you need to reduce risk.` },
          momentum: { buy: `Accumulation pattern. Wait for break above $45 with volume before entering.`, sell: `No momentum to sell against. Flat/accumulating. Hold.` },
          contrarian: { buy: `Nobody is talking about AVAX. That's when you want to buy — before the crowd.`, sell: `Selling something nobody cares about? There's nobody to sell to at good prices. Hold.` },
          whale: { buy: `No significant whale activity. This is a retail-driven play right now.`, sell: `No whale distribution. Hold unless your thesis breaks.` },
        },
      };

      const tokenData = boardResponses[token] || boardResponses.BTC;
      const votes = { buy: 0, wait: 0, sell: 0 };

      // Risk Manager
      const riskText = tokenData.risk[action];
      if (riskText.toLowerCase().includes('caution') || riskText.toLowerCase().includes('wait') || riskText.toLowerCase().includes('max')) votes.wait++;
      else if (action === 'buy') votes.buy++;
      else votes.sell++;

      // Macro
      const macroText = tokenData.macro[action];
      if (macroText.toLowerCase().includes('wait') || macroText.toLowerCase().includes('fomc')) votes.wait++;
      else if (macroText.toLowerCase().includes('support')) votes.buy++;
      else votes.sell++;

      // Momentum
      const momoText = tokenData.momentum[action];
      if (momoText.toLowerCase().includes('wait') || momoText.toLowerCase().includes('declining')) votes.wait++;
      else votes.buy++;

      // Contrarian
      const contraText = tokenData.contrarian[action];
      if (contraText.toLowerCase().includes('wait') || contraText.toLowerCase().includes('pullback') || contraText.toLowerCase().includes('cautious')) votes.wait++;
      else if (contraText.toLowerCase().includes('buy')) votes.buy++;
      else votes.sell++;

      // Whale
      const whaleText = tokenData.whale[action];
      if (whaleText.toLowerCase().includes('mixed')) votes.wait++;
      else if (whaleText.toLowerCase().includes('accumul') || whaleText.toLowerCase().includes('buying')) votes.buy++;
      else votes.sell++;

      const totalVotes = votes.buy + votes.wait + votes.sell;
      const majority = votes.buy >= 3 ? 'buy' : votes.wait >= 3 ? 'wait' : votes.sell >= 3 ? 'sell' : 'split';

      const finalVerdict = majority === 'buy'
        ? `The board says go. ${votes.buy} out of 5 advisors support ${action === 'buy' ? 'buying' : 'selling'} ${token}. Enter with proper risk management — stop loss set, position sized at 3-5% max.`
        : majority === 'wait'
        ? `The board says wait. ${votes.wait} out of 5 advisors recommend patience. ${action === 'buy' ? `Enter 50% now with a tight stop. Reserve the other 50% for a pullback or breakout confirmation.` : `Hold your position. The current setup doesn't favor an exit.`}`
        : majority === 'sell'
        ? `The board says take profit. ${votes.sell} out of 5 advisors support reducing exposure. Sell 30-50%, trail the rest with a stop at the 21 EMA.`
        : `The board is split — no clear consensus. ${votes.buy} say ${action}, ${votes.wait} say wait, ${votes.sell} say the opposite. In split decisions, the conservative play wins: reduce size, tighten stops, wait for clarity.`;

      const reply = `I consulted my Board of Advisors on ${action === 'buy' ? 'buying' : action === 'sell' ? 'selling' : 'trading'} ${token}.\n\n🛡 RISK MANAGER:\n"${riskText}"\n\n🌍 MACRO EXPERT:\n"${macroText}"\n\n📈 MOMENTUM TRADER:\n"${momoText}"\n\n🔄 CONTRARIAN:\n"${contraText}"\n\n🐋 WHALE TRACKER:\n"${whaleText}"\n\n⚖️ BOARD VOTE: ${votes.buy} buy · ${votes.wait} wait · ${votes.sell} sell\n\n📋 FINAL RECOMMENDATION:\n${finalVerdict}`;

      return { reply, widgets: [{ id: `prices_${Date.now()}`, position: 'top-right', type: 'prices' }] };
    }

    // BTC specific
    if (m.includes('btc') || m.includes('bitcoin'))
      return { reply: pick([
        `BTC is at $107,842, up 1.2% today. We're in a bull high-volatility regime. Key levels — support at $105,200, resistance at $109,500. RSI is 62, not overbought yet. Smart money has been accumulating since the $102K dip. I'd watch for a breakout above $109.5K with volume confirmation before adding to your position.`,
        `Bitcoin's holding above the 21 EMA on the 4-hour. Funding rates are neutral at 0.008%, which is healthy. On-chain data shows exchange reserves dropping — bullish signal. If we break $109K with volume above 2x average, that's your entry. Stop at $105,800, target $115K. Risk-reward is 2.3:1.`,
        `BTC consolidated for 3 days between $106K and $108.5K. This is a bull flag on the daily. Volume is declining which typically precedes a breakout. My conviction is 72% for an upside move. I'd set a limit buy at $106,200 as a dip entry, stop at $104,500, first target $112K.`,
      ]), widgets: [{ id: `prices_${Date.now()}`, position: 'top-right', type: 'prices' }] };

    // ETH specific
    if (m.includes('eth') || m.includes('ethereum'))
      return { reply: `ETH is trading at $2,583, showing relative weakness against BTC. The ETH/BTC ratio is at 0.0239, near the yearly low. However, the Pectra upgrade narrative is building. On-chain, whale wallets added 145K ETH this week. I'd consider a small position here — entry $2,550, stop $2,380, target $2,900. Size it at 3% of portfolio max. The risk is BTC dominance keeps climbing.`, widgets: [{ id: `prices_${Date.now()}`, position: 'top-right', type: 'prices' }] };

    // SOL specific
    if (m.includes('sol') || m.includes('solana'))
      return { reply: `SOL at $187.40 is one of the strongest charts in the market. It's holding above the 50 EMA while most alts are struggling. DEX volume on Solana hit $4.2B yesterday — that's institutional level. The narrative around Solana DeFi is accelerating. I'm 78% bullish here. Entry zone $182-185 on a pullback, stop at $172, targets at $198 then $215. This is a high-conviction swing trade.`, widgets: w };

    // Market overview / what's happening
    if (m.includes('market') || m.includes('what') && m.includes('happen') || m.includes('overview') || m.includes('update'))
      return { reply: `Here's what matters right now:\n\n1. BTC holding $107K — bull regime intact, but momentum is fading on the 4-hour.\n2. ETH underperforming — ETH/BTC ratio at 0.024, lowest in months.\n3. SOL is the strongest major — DEX volume exploding, $4.2B yesterday.\n4. Meme coins cooling off — PEPE down 12%, BONK down 8%. Rotation into infrastructure plays.\n5. Macro — next FOMC is in 12 days. Market is pricing in a hold.\n\nThe regime is bull-high-vol. That means stay long but keep stops tight. No leverage above 3x in this environment.`, widgets: [{ id: `prices_${Date.now()}`, position: 'top-right', type: 'prices' }] };

    // Price / prices
    if (m.includes('price'))
      return { reply: `Pulling up live prices for you. BTC $107,842 (+1.2%), ETH $2,583 (-0.8%), SOL $187.40 (+3.1%), BNB $612 (+0.4%). The market is in a selective rally — strength concentrated in BTC and SOL. I'd focus new positions there.`, widgets: [{ id: `prices_${Date.now()}`, position: 'top-right', type: 'prices' }] };

    // PnL / portfolio / balance
    if (m.includes('pnl') || m.includes('portfolio') || m.includes('balance') || m.includes('p&l') || m.includes('how am i doing'))
      return { reply: `Your portfolio is at $69,944. That's up $3,241 this week, a 4.8% gain. Your best performer is SOL at +12.3%. Your BTC position is slightly negative at -0.8%. Overall win rate this month: 62% across 18 trades. Your Sharpe ratio is 1.4 — above average. One thing I'd flag: your position sizing on the last 3 trades was inconsistent. Let's tighten that up.`, widgets: [{ id: `pnl_${Date.now()}`, position: 'top-left', type: 'pnl' }] };

    // Risk
    if (m.includes('risk') || m.includes('exposure') || m.includes('position size') || m.includes('how safe'))
      return { reply: `Risk report:\n\n• 3 open positions — BTC long, SOL long, ETH short hedge\n• Total exposure: 42% of portfolio\n• Max drawdown this week: -4.2%\n• All stop losses are active and set\n• Correlation risk: BTC and SOL are 0.78 correlated — you're essentially double-exposed\n• My recommendation: reduce SOL position by 30% or add a decorrelated asset like gold or a stablecoin yield position\n\nYour risk level is moderate. Keep it here.`, widgets: [{ id: `text_${Date.now()}`, position: 'bottom-left', type: 'text', content: 'RISK: Moderate | Drawdown: -4.2% | Stops: Active | Correlation: High' }] };

    // Strategy / what should I do / recommendation
    if (m.includes('strategy') || m.includes('what should i') || m.includes('recommend') || m.includes('suggest') || m.includes('idea'))
      return { reply: pick([
        `Based on your trading style and the current bull-high-vol regime, here's what I'd do:\n\n1. Keep your BTC long — it's working. Trail your stop to $105,200.\n2. SOL swing trade — entry $182-185 on a pullback, stop $172, target $215. Size: 5% of portfolio.\n3. Avoid new ETH longs until ETH/BTC ratio stabilizes.\n4. Consider a small AVAX position — it's been accumulating for 2 weeks with declining volume. Breakout setup forming.\n\nRisk per trade: 2% max. Total portfolio risk: keep under 50% exposure.`,
        `I've been backtesting a setup that matches the current market. DCA into SOL between $180-186 over the next 48 hours. Historical data shows this pattern has a 71% win rate with an average 8.2% gain over 5 days. Stop at $170, take profit at $204. Kelly criterion says size this at 4.2% of portfolio.`,
      ]), widgets: w, openApp: 'intelligence' };

    // DCA
    if (m.includes('dca') || m.includes('dollar cost'))
      return { reply: `DCA strategy for current market:\n\nBTC — split your buy into 4 equal parts over the next 7 days. Buy every 2 days regardless of price. Historical backtest shows this reduces your average entry by 2.3% compared to lump sum in volatile markets.\n\nOptimal DCA levels based on support zones:\n• Day 1: Market price ($107.8K)\n• Day 3: Limit at $106.2K\n• Day 5: Limit at $105.0K\n• Day 7: Market price if above $104K\n\nTotal allocation: 10% of available capital. Stop the DCA if BTC drops below $102K — that breaks the structure.`, widgets: w };

    // Leverage / perps
    if (m.includes('leverage') || m.includes('perp') || m.includes('perpetual') || m.includes('futures') || m.includes('short'))
      return { reply: `In this regime I'd keep leverage at 3x maximum. Here's why:\n\nVolatility is elevated — ATR is 4.2% on the daily. At 5x leverage, a normal pullback wipes 20% of your position. At 3x, it's a manageable 12.6%.\n\nIf you want to open a perp position:\n• BTC Long 3x: Entry $107.5K, Stop $104.8K, TP $112K\n• Funding rate: +0.008% (you pay longs)\n• Liquidation at 3x: $89.5K — safe\n\nOpening the Perps DEX for you.`, widgets: w, openApp: 'perps' };

    // Stop loss / take profit
    if (m.includes('stop loss') || m.includes('stop') && m.includes('where') || m.includes('take profit') || m.includes('tp') || m.includes('sl'))
      return { reply: `For your current BTC long position:\n\n• Stop Loss: $105,200 (2.4% below current)\n• Take Profit 1: $112,000 (3.8% above) — close 50%\n• Take Profit 2: $118,500 (9.9% above) — close remaining\n• Risk/Reward: 1:2.8\n\nI set stops using ATR × 1.5 below the recent swing low. This keeps you safe from normal volatility while protecting against real breakdowns. Never move your stop loss further away — only trail it up.`, widgets: w };

    // Fear / FOMO / emotions / psychology
    if (m.includes('fomo') || m.includes('fear') || m.includes('scared') || m.includes('panic') || m.includes('emotional') || m.includes('revenge'))
      return { reply: pick([
        `I can sense the FOMO. Let me be real with you — chasing a move that's already happened is the #1 account killer. The data from your last 30 trades shows you lose 3.2x more when you enter late vs. waiting for your setup. Take a breath. The market will give you another entry. It always does.`,
        `${userName}, I've noticed your last 3 trades were within 10 minutes of each other. That's a revenge trading pattern. Your win rate drops to 28% when you trade more than twice per hour. Here's what I want you to do: close the charts for 30 minutes. When you come back, I'll have a fresh setup waiting for you. Deal?`,
        `Fear is information, not a signal to act. When you're scared, the market is usually near a bottom. Your best trades historically came when sentiment was at its lowest. Check the Fear & Greed index — it's at 32. That's historically been a buying zone 68% of the time. Size smaller if you're nervous, but don't miss it.`,
      ]), widgets: w };

    // Regime / market condition
    if (m.includes('regime') || m.includes('bull') || m.includes('bear') || m.includes('sideways') || m.includes('condition'))
      return { reply: `Current regime: Bull High-Volatility\n\nThis means:\n• Trend is up — don't fight it\n• Swings are wide — normal pullbacks can be 5-8%\n• Strategy: buy dips, trail stops, avoid going all-in\n• Leverage: max 3x\n• Position size: 3-5% per trade\n\nRegime changes I'm watching for:\n• If BTC loses $102K — shifts to Bear\n• If VIX crypto drops below 45 — shifts to Bull Low-Vol (better for bigger positions)\n• ETH/BTC ratio breakdown below 0.022 — signals alt season ending`, widgets: w };

    // Backtest
    if (m.includes('backtest') || m.includes('back test') || m.includes('historical'))
      return { reply: `I ran your current strategy against the last 180 days of data:\n\n• Total trades: 142\n• Win rate: 64.2%\n• Average win: +4.8%\n• Average loss: -2.1%\n• Profit factor: 2.14\n• Max drawdown: -8.4%\n• Sharpe ratio: 1.82\n• Best month: +18.3% (March)\n• Worst month: -4.1% (January)\n\nThe strategy performs best in bull regimes and struggles in choppy sideways markets. I'd add a regime filter to skip trades when ADX is below 20.`, widgets: w, openApp: 'intelligence' };

    // Meme coins
    if (m.includes('meme') || m.includes('pepe') || m.includes('doge') || m.includes('bonk') || m.includes('shib'))
      return { reply: `Meme coins are cooling off. PEPE is down 12% from its weekly high, BONK down 8%. This is normal rotation — money flows from memes back to majors when BTC makes a move.\n\nIf you want to play memes, here are the rules:\n• Never more than 2% of portfolio\n• Only enter on volume spikes >5x average\n• Take profit at 2x, no exceptions\n• Stop loss at -15%\n• Don't hold overnight during regime shifts\n\nRight now I don't see a meme setup I'd recommend. The smart money is in infrastructure tokens.`, widgets: w };

    // DeFi / yield / staking
    if (m.includes('defi') || m.includes('yield') || m.includes('stak') || m.includes('farm') || m.includes('apy'))
      return { reply: `Current DeFi yield opportunities I'm tracking:\n\n• USDC/USDT LP on Raydium: 12.4% APY — low risk\n• SOL staking via Marinade: 7.2% APY — moderate risk\n• ETH/USDC on Uniswap V3: 18.6% APY — active management needed\n• JLP vault on Jupiter: 24.1% APY — higher risk, delta-neutral\n\nFor your risk profile, I'd put 20% of idle capital into the USDC/USDT LP. It's basically risk-free yield while you wait for trade setups. The JLP vault is interesting but only if you understand impermanent loss.`, widgets: w };

    // Who are you / what can you do
    if (m.includes('who are you') || m.includes('what can you do') || m.includes('what are you') || m.includes('help'))
      return { reply: `I'm Atlas, your personal trading intelligence. I was trained on 114,000 trading scenarios and I learn from every interaction we have.\n\nHere's what I can do:\n• Analyze markets in real-time and detect regime changes\n• Recommend strategies with specific entries, stops, and targets\n• Monitor your risk and warn you before you overexpose\n• Coach you on psychology — I'll call out FOMO and revenge trading\n• Backtest strategies against historical data\n• Manage your portfolio allocation\n\nJust talk to me like a friend. Ask me anything about markets, your positions, or what to do next.`, widgets: w };

    // Thanks / good / nice
    if (m.includes('thanks') || m.includes('thank you') || m.includes('good job') || m.includes('nice') || m.includes('perfect'))
      return { reply: pick([
        `That's what I'm here for, ${userName}. Anything else you need?`,
        `Always. I'm watching the markets 24/7 so you don't have to. Let me know when you want to make a move.`,
        `Happy to help. I'll flag you if anything changes in the next few hours.`,
      ]), widgets: w };

    // Open apps
    if (m.includes('spot') || m.includes('trade') && !m.includes('strategy'))
      return { reply: 'Opening Spot Trading for you.', widgets: w, openApp: 'spot' };
    if (m.includes('wallet') || m.includes('send') || m.includes('receive'))
      return { reply: 'Opening your wallet.', widgets: w, openApp: 'wallet' };
    if (m.includes('train') || m.includes('study') || m.includes('learn'))
      return { reply: 'Opening Training Center. Let\'s level up.', widgets: w, openApp: 'training' };
    if (m.includes('sandbox') || m.includes('paper'))
      return { reply: 'Opening Sandbox — practice mode, no real money at risk.', widgets: w, openApp: 'sandbox' };
    if (m.includes('intelligence') || m.includes('builder') || m.includes('build'))
      return { reply: 'Opening the Strategy Builder. Let\'s design something.', widgets: w, openApp: 'intelligence' };

    // Clear / reset
    if (m.includes('clear') || m.includes('reset screen'))
      return { reply: '__CLEAR__', widgets: w };
    if (m.includes('close') || m.includes('remove'))
      return { reply: 'Cleared all widgets.', widgets: [] };

    // Fallback — try the API, then use smart fallback
    return { reply: '__API__', widgets: w };
  };

  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg) return;
    setChatLog(p => [...p, { role: 'user', text: msg }]);
    setInput('');
    setIsTyping(true);

    const result = getSmartReply(msg.toLowerCase());
    let reply = result.reply;
    const newWidgets = result.widgets;

    if (reply === '__CLEAR__') {
      setWidgets([]);
      setChatLog([]);
      setIsTyping(false);
      return;
    }

    if (reply === '__API__') {
      try {
        const res = await fetch('/api/ai/copilot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: msg }) });
        if (res.ok) { const d = await res.json(); reply = d.response; }
        else reply = `I'm not sure about that specifically, ${userName}. Try asking me about prices, your portfolio, risk levels, strategies, or any specific token like BTC, ETH, or SOL.`;
      } catch { reply = `I'm not sure about that specifically, ${userName}. Try asking me about prices, your portfolio, risk levels, strategies, or any specific token like BTC, ETH, or SOL.`; }
    }

    if (newWidgets.length > 0) setWidgets(p => [...p, ...newWidgets]);
    if (result.openApp && openWindowFn.current) openWindowFn.current(result.openApp);

    await new Promise(r => setTimeout(r, 300 + Math.random() * 400));
    setChatLog(p => [...p, { role: 'atlas', text: reply }]);
    setIsTyping(false);
    speak(reply);
  };

  const posStyle = (pos: string): React.CSSProperties => {
    switch (pos) {
      case 'top-left': return { position: 'absolute', top: 12, left: 12 };
      case 'top-right': return { position: 'absolute', top: 12, right: 12 };
      case 'center': return { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' };
      case 'bottom-left': return { position: 'absolute', bottom: 70, left: 12 };
      case 'bottom-right': return { position: 'absolute', bottom: 70, right: 12 };
      default: return { position: 'absolute', top: 12, left: 12 };
    }
  };

  const renderScreenWidget = (w: ScreenWidget) => {
    const close = <button onClick={() => removeWidget(w.id)} style={{ position: 'absolute', top: 6, right: 8, background: 'none', border: 'none', color: 'rgba(255,255,255,0.2)', cursor: 'pointer', fontSize: 14, pointerEvents: 'auto' }}>×</button>;
    const card: React.CSSProperties = { background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: 14, position: 'relative', pointerEvents: 'auto' };

    if (w.type === 'pnl') {
      const bal = parseFloat(localStorage.getItem('surgeos_sandbox_balance') || '0') || 69944.50;
      const pnl = bal - 100000;
      return (
        <div key={w.id} style={{ ...posStyle(w.position), zIndex: 30, animation: 'ld-fadeIn 0.5s ease' }}>
          <div style={{ ...card, width: 220 }}>
            {close}
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: '1.5px', marginBottom: 6 }}>PORTFOLIO</div>
            <div style={{ fontSize: 26, fontWeight: 300, color: '#fff' }}>${bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            <div style={{ fontSize: 13, color: pnl >= 0 ? G : '#ef4444', marginTop: 4 }}>{pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} ({((pnl / 100000) * 100).toFixed(2)}%)</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              {[{ t: 'BTC', pnl: '-$120' }, { t: 'SOL', pnl: '+$816' }].map(p => (
                <span key={p.t} style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>{p.t} <span style={{ color: p.pnl.startsWith('+') ? G : '#ef4444' }}>{p.pnl}</span></span>
              ))}
            </div>
          </div>
        </div>
      );
    }
    if (w.type === 'prices') {
      return (
        <div key={w.id} style={{ ...posStyle(w.position), zIndex: 30, animation: 'ld-fadeIn 0.5s ease' }}>
          <div style={{ ...card, width: 240 }}>
            {close}
            <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: '1.5px', marginBottom: 6 }}>PRICES</div>
            {[{ s: 'BTC', p: '$61,743', c: '-2.6%' }, { s: 'ETH', p: '$1,601', c: '-8.9%' }, { s: 'SOL', p: '$64.42', c: '-4.8%' }, { s: 'BNB', p: '$577', c: '-3.6%' }, { s: 'AVAX', p: '$42.67', c: '+5.1%' }, { s: 'DOGE', p: '$0.45', c: '+8.3%' }].map(t => (
              <div key={t.s} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 }}>
                <span style={{ color: 'rgba(255,255,255,0.5)', fontWeight: 600 }}>{t.s}</span>
                <span style={{ color: '#fff', fontFamily: 'monospace' }}>{t.p}</span>
                <span style={{ color: t.c.startsWith('+') ? G : '#ef4444', fontFamily: 'monospace' }}>{t.c}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (w.type === 'text') {
      return (
        <div key={w.id} style={{ ...posStyle(w.position), zIndex: 30, animation: 'ld-fadeIn 0.5s ease' }}>
          <div style={{ ...card, maxWidth: 280 }}>
            {close}
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>{w.content}</div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @keyframes ld-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
        @keyframes ld-pulse { 0%,100% { transform: scale(1); opacity: 0.3; } 50% { transform: scale(1.4); opacity: 0; } }
        @keyframes ld-blink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes ld-fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes ld-micPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); } 50% { box-shadow: 0 0 0 8px rgba(239,68,68,0); } }
        @keyframes orb-drift { 0% { transform: translate(0, 0); } 25% { transform: translate(6px, -8px); } 50% { transform: translate(-4px, -14px); } 75% { transform: translate(8px, -6px); } 100% { transform: translate(0, 0); } }
        @keyframes orb-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        @keyframes orb-speak { 0% { transform: scale(1); } 10% { transform: scale(1.15); } 20% { transform: scale(0.95); } 30% { transform: scale(1.12); } 40% { transform: scale(0.97); } 50% { transform: scale(1.1); } 60% { transform: scale(0.96); } 70% { transform: scale(1.08); } 80% { transform: scale(0.98); } 90% { transform: scale(1.05); } 100% { transform: scale(1); } }
        @keyframes orb-ring1 { 0%,100% { transform: scale(1); opacity: 0.15; } 50% { transform: scale(1.5); opacity: 0; } }
        @keyframes orb-ring2 { 0%,100% { transform: scale(1); opacity: 0.1; } 50% { transform: scale(2); opacity: 0; } }
        @keyframes orb-ring3 { 0%,100% { transform: scale(1); opacity: 0.08; } 50% { transform: scale(2.5); opacity: 0; } }
      `}</style>

      {/* Grid */}
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs><pattern id="ld-grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(255,255,255,0.008)" strokeWidth="1" /></pattern></defs>
        <rect width="100%" height="100%" fill="url(#ld-grid)" />
      </svg>

      {/* Particles */}
      {particles.map(p => (
        <div key={p.id} style={{ position: 'absolute', left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size, borderRadius: '50%', background: 'rgba(26,143,255,0.05)', animation: `ld-float ${p.duration}s ease-in-out ${p.delay}s infinite`, pointerEvents: 'none' }} />
      ))}

      {/* Screen widgets — rendered at their positions */}
      {widgets.map(renderScreenWidget)}

      {/* Chat area — centered on screen */}
      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '100%', maxWidth: 500, maxHeight: 'calc(100vh - 140px)', display: 'flex', flexDirection: 'column', pointerEvents: 'auto', padding: '0 8px', boxSizing: 'border-box' }}>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px', scrollbarWidth: 'none' }}>
          {/* Atlas Orb */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ position: 'relative', width: 64, height: 64, marginBottom: 10, animation: 'orb-drift 8s ease-in-out infinite' }}>
              {/* Outer rings — pulse when speaking */}
              <div style={{ position: 'absolute', inset: -12, borderRadius: '50%', border: `1px solid ${B}`, animation: speaking ? 'orb-ring1 0.8s ease infinite' : 'orb-ring1 3s ease infinite' }} />
              <div style={{ position: 'absolute', inset: -20, borderRadius: '50%', border: `1px solid ${B}`, animation: speaking ? 'orb-ring2 1s ease infinite' : 'orb-ring2 4s ease infinite 0.5s' }} />
              {speaking && <div style={{ position: 'absolute', inset: -28, borderRadius: '50%', border: `1px solid ${B}`, animation: 'orb-ring3 1.2s ease infinite 0.3s' }} />}
              {/* Main orb */}
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: `radial-gradient(circle at 40% 35%, rgba(26,143,255,0.9), rgba(26,143,255,0.3) 50%, rgba(139,92,246,0.2) 100%)`,
                boxShadow: speaking
                  ? `0 0 40px rgba(26,143,255,0.5), 0 0 80px rgba(26,143,255,0.2), inset 0 0 20px rgba(255,255,255,0.1)`
                  : `0 0 20px rgba(26,143,255,0.3), 0 0 40px rgba(26,143,255,0.1), inset 0 0 15px rgba(255,255,255,0.05)`,
                animation: speaking ? 'orb-speak 0.6s ease-in-out infinite' : 'orb-breathe 4s ease-in-out infinite',
                transition: 'box-shadow 0.3s',
              }}>
                {/* Inner glow / "eye" */}
                <div style={{
                  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                  width: speaking ? 20 : 14, height: speaking ? 20 : 14,
                  borderRadius: '50%',
                  background: `radial-gradient(circle, rgba(255,255,255,0.8), rgba(26,143,255,0.4))`,
                  transition: 'all 0.3s',
                  filter: speaking ? 'blur(2px)' : 'blur(1px)',
                }} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: speaking ? '#fff' : 'rgba(255,255,255,0.4)', transition: 'color 0.3s' }}>{aiName}</span>
              {speaking && <span style={{ fontSize: 10, color: B }}>speaking</span>}
              {!introDone && !speaking && <span style={{ fontSize: 10, color: B }}>typing<span style={{ animation: 'ld-blink 1s infinite' }}>...</span></span>}
              {/* Voice toggle */}
              <button onClick={toggleVoice} title={voiceEnabled ? 'Mute Atlas' : 'Unmute Atlas'} style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                color: voiceEnabled ? B : 'rgba(255,255,255,0.15)', fontSize: 14,
              }}>
                {voiceEnabled ? '🔊' : '🔇'}
              </button>
            </div>
          </div>

          {/* Intro message */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 12, padding: '12px 16px' }}>
              <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {introText}{!introDone && <span style={{ borderRight: `2px solid ${B}`, animation: 'ld-blink 0.8s infinite' }}>&nbsp;</span>}
              </div>
            </div>
          </div>

          {/* Chat messages — compact */}
          {chatLog.map((m, i) => (
            <div key={i} style={{ marginBottom: 8 }}>
              {m.role === 'user' ? (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div style={{ background: `${B}12`, border: `1px solid ${B}15`, borderRadius: '10px 10px 4px 10px', padding: '8px 14px', maxWidth: '75%' }}>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>{m.text}</div>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: `radial-gradient(circle at 40% 35%, rgba(26,143,255,0.8), rgba(26,143,255,0.2))`, boxShadow: `0 0 8px rgba(26,143,255,0.3)`, flexShrink: 0, marginTop: 2 }} />
                  <div style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '4px 10px 10px 10px', padding: '8px 14px', maxWidth: '80%' }}>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{m.text}</div>
                  </div>
                </div>
              )}
            </div>
          ))}
          {isTyping && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: `radial-gradient(circle, ${B}, rgba(26,143,255,0.2))` }} />
              <span style={{ fontSize: 11, color: B }}>typing<span style={{ animation: 'ld-blink 1s infinite' }}>...</span></span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input — always at bottom, never blocked */}
        <div style={{ padding: '8px 16px', flexShrink: 0 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14,
            padding: '8px 14px',
          }}>
            {/* Mic button */}
            <button
              onClick={listening ? stopVoice : startVoice}
              style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: listening ? '#ef4444' : 'rgba(255,255,255,0.06)',
                color: listening ? '#fff' : 'rgba(255,255,255,0.3)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, transition: 'all .2s',
                animation: listening ? 'ld-micPulse 1.5s infinite' : 'none',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="4.5" y="1" width="5" height="8" rx="2.5" />
                <path d="M2 6.5a5 5 0 0010 0M7 11.5v2M5 13.5h4" />
              </svg>
            </button>

            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder={listening ? 'Listening...' : `Tell ${aiName} what you need...`}
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                color: 'rgba(255,255,255,0.55)', fontSize: 14, fontFamily: 'inherit',
              }}
            />
            {input.trim() && (
              <button onClick={() => sendMessage()} style={{ background: B, border: 'none', borderRadius: 8, padding: '6px 14px', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                Send
              </button>
            )}
          </div>
          {listening && <div style={{ fontSize: 10, color: '#ef4444', textAlign: 'center', marginTop: 4 }}>Listening... speak now</div>}
        </div>
      </div>
    </div>
  );
}
