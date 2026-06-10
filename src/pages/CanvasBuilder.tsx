import { useState, useCallback, useRef, useMemo, useEffect, type CSSProperties, type DragEvent, type ReactNode, type ReactElement } from 'react'
import { showToast } from '../components/Toast'
import { createStrategy, listStrategies, getStrategy, updateStrategy } from '../api/strategies'
import { apiPost } from '../api/client'
import {
  BrainIcon, WhaleIcon, ChartUpIcon, ChartDownIcon, ShieldIcon, BarChartIcon,
  FireIcon, MoneyIcon, LightningIcon, TargetIcon, LoopIcon, StopIcon,
  EyeIcon, UnlockIcon, AlertTriangleIcon, HoneypotIcon, ChatIcon, NewsIcon,
  InsiderIcon, MegaphoneIcon, WaveIcon, PlusCircleIcon, SparkleIcon, LiquidityIcon,
  StopSignIcon, RocketIcon, signalIconMap, templateIconMap,
  CrossoverIcon, RSIIcon, MACDIcon, TrendUpIcon, TrendDownIcon, BreakoutIcon,
  SupportIcon, VolatilityIcon, BuyPressureIcon, SellPressureIcon, ContractIcon,
  TaxIcon, RugIcon, ScaleIcon, DCAIcon, LimitIcon, TrailingStopIcon, EmergencyIcon,
  PlayIcon, PauseIcon, ClockIcon, RestartIcon, LadderIcon, BreakevenIcon,
  NotIcon, IfElseIcon, MultiTokenIcon, RiskControlIcon, CopyIcon, CodeIcon,
} from '../lib/icons'
import ReactFlow, {
  Background,
  Controls,
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  MarkerType,
  type Connection,
  type NodeTypes,
  Handle,
  Position,
  type NodeProps,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow'
import 'reactflow/dist/style.css'

/* ------------------------------------------------------------------ */
/*  Style helpers                                                      */
/* ------------------------------------------------------------------ */

const card: CSSProperties = {
  background: '#0a0a0a',
  border: '1px solid #1a1a1a',
  borderRadius: 12,
  padding: 20,
}

const GREEN = '#00d4aa'
const BLUE = '#3b82f6'
const PURPLE = '#8b5cf6'
const GOLD = '#c9a84c'
const RED = '#ef4444'
const ORANGE = '#f97316'
const WHITE_EDGE = '#e2e8f0'
const CYAN = '#06b6d4'
const PINK = '#ec4899'
const TEAL = '#14b8a6'

/* ------------------------------------------------------------------ */
/*  Signal IR definitions                                              */
/* ------------------------------------------------------------------ */

interface SignalDef {
  id: string
  name: string
  icon: ReactNode
  desc: string
  params: Record<string, string>
  /** Used for drag-and-drop to determine node type */
  nodeType?: 'condition' | 'monitor' | 'loop' | 'stop' | 'takeProfit' | 'stopLoss' | 'action' | 'dca' | 'rebuyDip' | 'profitLadder' | 'riskControl' | 'multiToken' | 'wait' | 'not' | 'ifElse' | 'operator'
  /** For action signals, specifies the action category */
  actionCategory?: 'buy' | 'sell' | 'risk' | 'management' | 'position'
}

const walletSignals: SignalDef[] = [
  { id: 'smart_money_buy', name: 'Smart Money Buy', icon: <BrainIcon />, desc: 'Top wallets buying', params: { count: '>=3', withinMinutes: '30' } },
  { id: 'whale_buy', name: 'Whale Buy', icon: <WhaleIcon />, desc: 'Large USD purchase', params: { minUsd: '50000', withinMinutes: '60' } },
  { id: 'insider_wallet_buy', name: 'Insider Wallet Buy', icon: <InsiderIcon />, desc: 'Insider wallets active', params: { minWallets: '2', withinMinutes: '30' } },
  { id: 'kol_wallet_buy', name: 'KOL Wallet Buy', icon: <MegaphoneIcon />, desc: 'KOL wallets buying', params: { withinMinutes: '60' } },
  { id: 'wallet_score', name: 'Wallet Score', icon: <TargetIcon />, desc: 'Aggregate wallet quality', params: { comparator: '>', value: '80' } },
]

const marketSignals: SignalDef[] = [
  { id: 'volume_increase', name: 'Volume Increase', icon: <BarChartIcon />, desc: 'Steady volume growth', params: { percent: '50', withinMinutes: '60' } },
  { id: 'volume_spike', name: 'Volume Spike', icon: <BarChartIcon />, desc: 'Sudden volume burst', params: { multiple: '3', withinMinutes: '30' } },
  { id: 'buy_pressure', name: 'Buy Pressure', icon: <BuyPressureIcon />, desc: 'More buys than sells', params: { ratio: '1.5', withinMinutes: '30' } },
  { id: 'sell_pressure', name: 'Sell Pressure', icon: <SellPressureIcon />, desc: 'More sells than buys', params: { ratio: '1.5', withinMinutes: '30' } },
  { id: 'liquidity_increase', name: 'Liquidity Increase', icon: <LiquidityIcon />, desc: 'Pool liquidity growing', params: { percent: '20', withinMinutes: '60' } },
  { id: 'liquidity_drop', name: 'Liquidity Drop', icon: <LiquidityIcon />, desc: 'Pool liquidity falling', params: { percent: '20', withinMinutes: '60' } },
  { id: 'price_increase', name: 'Price Increase', icon: <ChartUpIcon />, desc: 'Price up by %', params: { percent: '10', withinMinutes: '15' } },
  { id: 'price_drop', name: 'Price Drop', icon: <ChartDownIcon />, desc: 'Price down by %', params: { percent: '10', withinMinutes: '15' } },
  { id: 'volatility_increase', name: 'Volatility Increase', icon: <VolatilityIcon />, desc: 'Volatility expanding', params: { percent: '50', withinMinutes: '60' } },
]

const trendSignals: SignalDef[] = [
  { id: 'ema_cross', name: 'EMA Cross', icon: <CrossoverIcon />, desc: 'Exponential MA crossover', params: { fast: '9', slow: '21' } },
  { id: 'ma_cross', name: 'MA Cross', icon: <CrossoverIcon />, desc: 'Simple MA crossover', params: { fast: '20', slow: '50' } },
  { id: 'rsi', name: 'RSI', icon: <RSIIcon />, desc: 'Relative strength index threshold', params: { comparator: '>', value: '70' } },
  { id: 'macd', name: 'MACD', icon: <MACDIcon />, desc: 'MACD signal crossover', params: { fast: '12', slow: '26', signal: '9' } },
  { id: 'trend_confirmed', name: 'Trend Confirmed', icon: <TrendUpIcon />, desc: 'Trend direction confirmed', params: { direction: 'up', timeframe: '1h' } },
  { id: 'trend_broken', name: 'Trend Broken', icon: <TrendDownIcon />, desc: 'Trend reversal detected', params: { timeframe: '1h' } },
  { id: 'breakout', name: 'Breakout', icon: <BreakoutIcon />, desc: 'Price breaks resistance', params: { percent: '5', withinMinutes: '30' } },
  { id: 'support_bounce', name: 'Support Bounce', icon: <SupportIcon />, desc: 'Price bounces off support', params: { percent: '3', withinMinutes: '30' } },
]

const riskSignals: SignalDef[] = [
  { id: 'developer_selling', name: 'Developer Selling', icon: <AlertTriangleIcon />, desc: 'Dev selling tokens', params: { expected: 'true' } },
  { id: 'whale_dump', name: 'Whale Dump', icon: <WhaleIcon />, desc: 'Large sell detected', params: { minUsd: '50000', withinMinutes: '30' } },
  { id: 'liquidity_removed', name: 'Liquidity Removed', icon: <UnlockIcon />, desc: 'LP pulled', params: { expected: 'true' } },
  { id: 'honeypot_risk', name: 'Honeypot Risk', icon: <HoneypotIcon />, desc: 'Honeypot detected', params: { expected: 'false' } },
  { id: 'contract_risk', name: 'Contract Risk', icon: <ContractIcon />, desc: 'Suspicious code', params: { comparator: '>', value: '50' } },
  { id: 'tax_change', name: 'Tax Change', icon: <TaxIcon />, desc: 'Buy/sell tax modified', params: { maxTaxPercent: '10' } },
  { id: 'rug_probability', name: 'Rug Probability', icon: <RugIcon />, desc: 'Rug pull likelihood score', params: { comparator: '>', value: '60' } },
]

const socialSignals: SignalDef[] = [
  { id: 'social_surge', name: 'Social Surge', icon: <FireIcon />, desc: 'Social mentions spike', params: { percent: '200' } },
  { id: 'kol_mention', name: 'KOL Mention', icon: <ChatIcon />, desc: 'KOL mentions count', params: { count: '3' } },
  { id: 'narrative_trending', name: 'Narrative Trending', icon: <NewsIcon />, desc: 'Topic trending', params: { boolean: 'true' } },
]

/* Buy Actions */
const buyActions: SignalDef[] = [
  { id: 'market_buy', name: 'Market Buy', icon: <MoneyIcon />, desc: 'Buy at market price', params: { amount: '500' }, nodeType: 'action', actionCategory: 'buy' },
  { id: 'limit_buy', name: 'Limit Buy', icon: <LimitIcon />, desc: 'Buy at specified price', params: { limitPrice: '0', amount: '500' }, nodeType: 'action', actionCategory: 'buy' },
  { id: 'scale_in', name: 'Scale In', icon: <ScaleIcon />, desc: 'Gradually build position', params: { scalePercent: '25', intervals: '4' }, nodeType: 'action', actionCategory: 'buy' },
  { id: 'dca_buy', name: 'DCA Buy', icon: <DCAIcon />, desc: 'Dollar cost average', params: { dcaPercent: '20', dcaTriggerDrop: '10', maxDcaCount: '3' }, nodeType: 'dca', actionCategory: 'buy' },
  { id: 'rebuy_dip', name: 'Rebuy Dip', icon: <ChartDownIcon />, desc: 'Rebuy after dip', params: { dipPercent: '20', rebuyPercent: '20', maxRebuys: '3', cooldownMinutes: '30' }, nodeType: 'rebuyDip', actionCategory: 'buy' },
]

/* Sell Actions */
const sellActions: SignalDef[] = [
  { id: 'sell_10', name: 'Sell 10%', icon: <MoneyIcon />, desc: 'Sell 10% of position', params: { sellPercent: '10' }, nodeType: 'action', actionCategory: 'sell' },
  { id: 'sell_25', name: 'Sell 25%', icon: <MoneyIcon />, desc: 'Sell 25% of position', params: { sellPercent: '25' }, nodeType: 'action', actionCategory: 'sell' },
  { id: 'sell_50', name: 'Sell 50%', icon: <MoneyIcon />, desc: 'Sell 50% of position', params: { sellPercent: '50' }, nodeType: 'action', actionCategory: 'sell' },
  { id: 'sell_75', name: 'Sell 75%', icon: <MoneyIcon />, desc: 'Sell 75% of position', params: { sellPercent: '75' }, nodeType: 'action', actionCategory: 'sell' },
  { id: 'sell_100', name: 'Sell 100%', icon: <MoneyIcon />, desc: 'Sell 100% of position', params: { sellPercent: '100' }, nodeType: 'action', actionCategory: 'sell' },
  { id: 'sell_all', name: 'Sell All', icon: <MoneyIcon />, desc: 'Sell entire position', params: { sellPercent: '100' }, nodeType: 'action', actionCategory: 'sell' },
]

/* Risk Actions */
const riskActions: SignalDef[] = [
  { id: 'stop_loss', name: 'Stop Loss', icon: <StopSignIcon />, desc: 'Auto sell at loss %', params: { stopPercent: '15' }, nodeType: 'action', actionCategory: 'risk' },
  { id: 'trailing_stop', name: 'Trailing Stop', icon: <TrailingStopIcon />, desc: 'Trailing stop loss', params: { trailPercent: '5' }, nodeType: 'action', actionCategory: 'risk' },
  { id: 'move_stop_breakeven', name: 'Move Stop Breakeven', icon: <BreakevenIcon />, desc: 'Move stop to entry price', params: {}, nodeType: 'action', actionCategory: 'risk' },
  { id: 'emergency_exit', name: 'Emergency Exit', icon: <EmergencyIcon />, desc: 'Sell everything immediately', params: {}, nodeType: 'action', actionCategory: 'risk' },
]

/* Management Actions */
const managementActions: SignalDef[] = [
  { id: 'pause_bot', name: 'Pause Bot', icon: <PauseIcon />, desc: 'Pause the bot', params: {}, nodeType: 'action', actionCategory: 'management' },
  { id: 'resume_bot', name: 'Resume Bot', icon: <PlayIcon />, desc: 'Resume the bot', params: {}, nodeType: 'action', actionCategory: 'management' },
  { id: 'wait_action', name: 'Wait', icon: <ClockIcon />, desc: 'Wait for duration', params: { waitMinutes: '30' }, nodeType: 'wait', actionCategory: 'management' },
  { id: 'loop_action', name: 'Loop', icon: <LoopIcon />, desc: 'Restart from beginning', params: {}, nodeType: 'loop', actionCategory: 'management' },
  { id: 'restart_strategy', name: 'Restart Strategy', icon: <RestartIcon />, desc: 'Restart strategy from scratch', params: {}, nodeType: 'action', actionCategory: 'management' },
]

/* Position Management Actions */
const positionActions: SignalDef[] = [
  { id: 'take_profit', name: 'Take Profit', icon: <BarChartIcon />, desc: 'Sell at profit target', params: { profitPercent: '25', sellPercent: '50' }, nodeType: 'action', actionCategory: 'position' },
  { id: 'partial_take_profit', name: 'Partial Take Profit', icon: <BarChartIcon />, desc: 'Sell portion at target', params: { profitPercent: '25', sellPercent: '25' }, nodeType: 'action', actionCategory: 'position' },
  { id: 'scale_out', name: 'Scale Out', icon: <ScaleIcon />, desc: 'Gradually exit position', params: { scalePercent: '25', intervals: '4' }, nodeType: 'action', actionCategory: 'position' },
  { id: 'profit_ladder', name: 'Profit Ladder', icon: <LadderIcon />, desc: 'Multiple TP levels', params: {}, nodeType: 'profitLadder', actionCategory: 'position' },
  { id: 'monitor_position', name: 'Monitor Position', icon: <EyeIcon />, desc: 'Watch position P&L', params: {}, nodeType: 'monitor' },
]

/* Logic & Control */
const logicSignals: SignalDef[] = [
  { id: 'and_gate', name: 'AND', icon: <BarChartIcon />, desc: 'All conditions must be true', params: {}, nodeType: 'operator' },
  { id: 'or_gate', name: 'OR', icon: <BarChartIcon />, desc: 'Any condition must be true', params: {}, nodeType: 'operator' },
  { id: 'not_gate', name: 'NOT', icon: <NotIcon />, desc: 'Inverts condition', params: {}, nodeType: 'not' },
  { id: 'if_else', name: 'IF / ELSE', icon: <IfElseIcon />, desc: 'Two outputs: true and false', params: {}, nodeType: 'ifElse' },
  { id: 'wait_node', name: 'Wait', icon: <ClockIcon />, desc: 'Timer delay', params: { waitMinutes: '30' }, nodeType: 'wait' },
  { id: 'loop_node', name: 'Loop', icon: <LoopIcon />, desc: 'Loop back to start', params: {}, nodeType: 'loop' },
  { id: 'stop_node', name: 'Stop Bot', icon: <StopIcon />, desc: 'Stop the bot', params: {}, nodeType: 'stop' },
  { id: 'risk_control', name: 'Risk Control', icon: <RiskControlIcon />, desc: 'Risk management limits', params: {}, nodeType: 'riskControl' },
  { id: 'multi_token', name: 'Apply Scope', icon: <MultiTokenIcon />, desc: 'Token scope selector', params: {}, nodeType: 'multiToken' },
]

/* Solana-specific signals */
const solanaSignals: SignalDef[] = [
  { id: 'jupiter_swap', name: 'Jupiter Swap Detected', icon: <LightningIcon />, desc: 'Swap via Jupiter aggregator', params: { minUsd: '1000', withinMinutes: '30' } },
  { id: 'raydium_activity', name: 'Raydium Pool Activity', icon: <WaveIcon />, desc: 'Liquidity add/remove on Raydium', params: { minUsd: '5000', withinMinutes: '60' } },
  { id: 'sol_whale_buy', name: 'Solana Whale Buy', icon: <WhaleIcon />, desc: 'Large SOL purchase (>$10K)', params: { minUsd: '10000', withinMinutes: '60' } },
  { id: 'sol_smart_money', name: 'Solana Smart Money', icon: <BrainIcon />, desc: 'Top Solana wallets buying', params: { count: '>=2', withinMinutes: '30' } },
  { id: 'sol_new_listing', name: 'New Token Listing', icon: <PlusCircleIcon />, desc: 'Just launched on Raydium/Jupiter', params: { maxMinutes: '60' } },
  { id: 'sol_volume_spike', name: 'Volume Spike', icon: <ChartUpIcon />, desc: 'Sudden volume increase', params: { multiplier: '3x', withinMinutes: '15' } },
]

/* Solana token quick-picks */
const solanaTokens = [
  { symbol: 'SOL', address: 'So11111111111111111111111111111111111111112' },
  { symbol: 'BONK', address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { symbol: 'JUP', address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  { symbol: 'WIF', address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
  { symbol: 'RNDR', address: 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof' },
]

const SOL_PURPLE = '#9945ff'

/* ------------------------------------------------------------------ */
/*  Auto-layout engine                                                 */
/* ------------------------------------------------------------------ */

const LAYOUT_COLS = {
  condition: 80,
  operator: 320,
  action: 520,
  position: 740,
  control: 520,
}
const Y_SPACING = 130
const Y_START = 60

function autoLayoutNodes(nodes: Node[]): Node[] {
  const conditions = nodes.filter(n => n.type === 'conditionNode')
  const operators = nodes.filter(n => n.type === 'operatorNode' || n.type === 'notNode' || n.type === 'ifElseNode')
  const actions = nodes.filter(n =>
    n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode' || n.type === 'profitLadderNode'
  )
  const positions = nodes.filter(n =>
    n.type === 'takeProfitNode' || n.type === 'stopLossNode' || n.type === 'monitorNode' ||
    n.type === 'riskControlNode' || n.type === 'multiTokenNode'
  )
  const controls = nodes.filter(n =>
    n.type === 'loopBackNode' || n.type === 'stopNode' || n.type === 'waitNode'
  )

  conditions.forEach((n, i) => {
    n.position = { x: LAYOUT_COLS.condition, y: Y_START + i * Y_SPACING }
  })
  operators.forEach((n, i) => {
    n.position = { x: LAYOUT_COLS.operator, y: Y_START + i * Y_SPACING }
  })
  actions.forEach((n, i) => {
    n.position = { x: LAYOUT_COLS.action, y: Y_START + i * Y_SPACING }
  })
  positions.forEach((n, i) => {
    n.position = { x: LAYOUT_COLS.position, y: Y_START + i * Y_SPACING }
  })

  // Control nodes go below actions
  const maxActionY = Math.max(...(actions.map(n => n.position?.y || 0)), Y_START + Y_SPACING)
  controls.forEach((n, i) => {
    n.position = { x: LAYOUT_COLS.control, y: maxActionY + Y_SPACING + i * Y_SPACING }
  })

  return [...nodes]
}

type NodeCategory = 'condition' | 'operator' | 'action' | 'position' | 'control'

function getNodeCategory(signalId: string, nodeTypeStr: string): NodeCategory {
  if (nodeTypeStr === 'conditionNode') return 'condition'
  if (nodeTypeStr === 'operatorNode' || nodeTypeStr === 'notNode' || nodeTypeStr === 'ifElseNode') return 'operator'
  if (nodeTypeStr === 'actionNode' || nodeTypeStr === 'dcaNode' || nodeTypeStr === 'rebuyDipNode' || nodeTypeStr === 'profitLadderNode') return 'action'
  if (nodeTypeStr === 'takeProfitNode' || nodeTypeStr === 'stopLossNode' || nodeTypeStr === 'monitorNode' || nodeTypeStr === 'riskControlNode' || nodeTypeStr === 'multiTokenNode') return 'position'
  if (nodeTypeStr === 'loopBackNode' || nodeTypeStr === 'stopNode' || nodeTypeStr === 'waitNode') return 'control'
  return 'condition'
}

/* ------------------------------------------------------------------ */
/*  Click feedback CSS (injected once)                                 */
/* ------------------------------------------------------------------ */

const CLICK_STYLE_ID = 'strategy-click-styles'
if (typeof document !== 'undefined' && !document.getElementById(CLICK_STYLE_ID)) {
  const style = document.createElement('style')
  style.id = CLICK_STYLE_ID
  style.textContent = `
    @keyframes nodeAppear {
      from { transform: scale(0.8); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }
    @keyframes palettePulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.05); }
      100% { transform: scale(1); }
    }
    .node-appear {
      animation: nodeAppear 0.25s ease-out;
    }
    .palette-pulse {
      animation: palettePulse 0.3s ease-in-out;
    }
    .palette-item-clickable {
      position: relative;
      transition: border-color 0.15s, transform 0.15s;
    }
    .palette-item-clickable:hover {
      transform: scale(1.03);
    }
    .palette-item-clickable:hover .palette-plus-icon {
      opacity: 1;
    }
    .palette-plus-icon {
      opacity: 0;
      transition: opacity 0.15s;
      font-size: 14px;
      font-weight: 700;
      line-height: 1;
    }
    @media (max-width: 768px) {
      .settings-drawer {
        top: auto !important;
        bottom: 0 !important;
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        max-height: 50vh !important;
        border-left: none !important;
        border-top: 1px solid #1a1a1a !important;
        border-radius: 16px 16px 0 0 !important;
      }
      .mode-selector-grid {
        grid-template-columns: 1fr !important;
      }
      .quick-bot-grid {
        grid-template-columns: 1fr !important;
      }
      .coach-option-grid {
        grid-template-columns: 1fr !important;
      }
    }
  `
  document.head.appendChild(style)
}

const evmSignalCategories = [
  { label: 'Wallet Signals', color: GREEN, signals: walletSignals },
  { label: 'Market Signals', color: BLUE, signals: marketSignals },
  { label: 'Trend Signals', color: CYAN, signals: trendSignals },
  { label: 'Risk Signals', color: RED, signals: riskSignals },
  { label: 'Social Signals', color: PURPLE, signals: socialSignals },
  { label: 'Buy Actions', color: GREEN, signals: buyActions },
  { label: 'Sell Actions', color: ORANGE, signals: sellActions },
  { label: 'Risk Actions', color: RED, signals: riskActions },
  { label: 'Position Management', color: TEAL, signals: positionActions },
  { label: 'Logic & Control', color: GOLD, signals: logicSignals },
]

const solanaSignalCategories = [
  { label: 'Solana Signals', color: SOL_PURPLE, signals: solanaSignals },
  { label: 'Market Signals', color: BLUE, signals: marketSignals },
  { label: 'Trend Signals', color: CYAN, signals: trendSignals },
  { label: 'Risk Signals', color: RED, signals: riskSignals },
  { label: 'Social Signals', color: PURPLE, signals: socialSignals },
  { label: 'Buy Actions', color: GREEN, signals: buyActions },
  { label: 'Sell Actions', color: ORANGE, signals: sellActions },
  { label: 'Risk Actions', color: RED, signals: riskActions },
  { label: 'Position Management', color: TEAL, signals: positionActions },
  { label: 'Logic & Control', color: GOLD, signals: logicSignals },
]

const allSignals = [
  ...walletSignals, ...marketSignals, ...trendSignals, ...riskSignals,
  ...socialSignals, ...solanaSignals,
  ...buyActions, ...sellActions, ...riskActions, ...managementActions, ...positionActions,
  ...logicSignals,
]

/* ------------------------------------------------------------------ */
/*  Edge color helper                                                  */
/* ------------------------------------------------------------------ */

const walletSignalIds = new Set(walletSignals.map(s => s.id))
const marketSignalIds = new Set(marketSignals.map(s => s.id))
const trendSignalIds = new Set(trendSignals.map(s => s.id))
const riskSignalIds = new Set(riskSignals.map(s => s.id))
const solanaSignalIds = new Set(solanaSignals.map(s => s.id))

function getEdgeColorForSourceNode(sourceNode: Node | undefined): string {
  if (!sourceNode) return WHITE_EDGE
  const signalId = sourceNode.data?.signalId as string | undefined
  const nodeType = sourceNode.type

  if (nodeType === 'loopBackNode') return GOLD
  if (nodeType === 'actionNode' || nodeType === 'monitorNode' || nodeType === 'stopNode') return WHITE_EDGE
  if (nodeType === 'operatorNode' || nodeType === 'notNode' || nodeType === 'ifElseNode') return WHITE_EDGE
  if (nodeType === 'takeProfitNode' || nodeType === 'stopLossNode') return GOLD
  if (nodeType === 'dcaNode' || nodeType === 'rebuyDipNode') return GREEN
  if (nodeType === 'profitLadderNode') return TEAL
  if (nodeType === 'riskControlNode') return RED
  if (nodeType === 'waitNode') return GOLD
  if (nodeType === 'multiTokenNode') return PINK

  if (signalId) {
    if (walletSignalIds.has(signalId)) return GREEN
    if (marketSignalIds.has(signalId)) return BLUE
    if (trendSignalIds.has(signalId)) return CYAN
    if (riskSignalIds.has(signalId)) return RED
    if (solanaSignalIds.has(signalId)) return SOL_PURPLE
  }

  return WHITE_EDGE
}

function makeStyledEdge(sourceNode: Node | undefined, src: string, tgt: string, isLoopBack = false): Edge {
  if (isLoopBack) {
    return {
      id: `e-${src}-${tgt}`,
      source: src,
      target: tgt,
      type: 'smoothstep',
      animated: true,
      style: { stroke: GOLD, strokeDasharray: '5 5', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: GOLD },
    }
  }
  const color = getEdgeColorForSourceNode(sourceNode)
  return {
    id: `e-${src}-${tgt}`,
    source: src,
    target: tgt,
    type: 'smoothstep',
    animated: false,
    style: { stroke: color, strokeWidth: 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color },
  }
}

/* ------------------------------------------------------------------ */
/*  Custom React Flow node components                                  */
/* ------------------------------------------------------------------ */

function NodeDeleteBtn({ onDelete }: { onDelete?: () => void }) {
  if (!onDelete) return null
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onDelete() }}
      title="Remove block"
      style={{
        position: 'absolute', top: -8, right: -8,
        width: 20, height: 20, borderRadius: '50%',
        background: '#ef4444', border: '2px solid #0a0a0a',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', zIndex: 10, padding: 0,
        opacity: 0.8, transition: 'opacity 0.15s, transform 0.15s',
      }}
      onMouseEnter={e => { e.currentTarget.style.opacity = '1'; e.currentTarget.style.transform = 'scale(1.2)' }}
      onMouseLeave={e => { e.currentTarget.style.opacity = '0.8'; e.currentTarget.style.transform = 'scale(1)' }}
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
        <path d="M2 2l6 6M8 2l-6 6" />
      </svg>
    </button>
  )
}

function ConditionNode({ data }: NodeProps) {
  const [editing, setEditing] = useState(false)
  const sig = allSignals.find(s => s.id === (data.signalId as string))
  const params = sig?.params || {}
  const paramKeys = Object.keys(params)

  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {}
    paramKeys.forEach(k => { v[k] = params[k] })
    return v
  })

  const updateValue = (key: string, val: string) => {
    setValues(prev => {
      const next = { ...prev, [key]: val }
      if (data.onDetailChange) {
        const detail = Object.entries(next).map(([k, v]) => `${k}: ${v}`).join(', ')
        ;(data.onDetailChange as (d: string, v: Record<string, string>) => void)(detail, next)
      }
      return next
    })
  }

  const paramLabels: Record<string, string> = {
    count: 'Count', minUsd: 'Min USD', withinMinutes: 'Within (min)', minWallets: 'Min Wallets',
    comparator: 'Comparator', value: 'Value', percent: 'Percent %', multiple: 'Multiplier',
    valueUsd: 'USD Amount', maxAgeMinutes: 'Max Age (min)', expected: 'Expected', boolean: 'Boolean',
    multiplier: 'Multiplier', maxMinutes: 'Max Age (min)', fast: 'Fast Period', slow: 'Slow Period',
    signal: 'Signal Line', direction: 'Direction', timeframe: 'Timeframe', ratio: 'Ratio',
    maxTaxPercent: 'Max Tax %',
  }

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${GREEN}`,
      borderRadius: 10,
      padding: editing ? '12px 14px 14px' : '10px 14px',
      minWidth: editing ? 260 : 170,
      color: '#e2e8f0',
      transition: 'all 0.2s ease',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: GREEN }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <div style={{ fontSize: 10, color: GREEN, fontWeight: 700 }}>IF</div>
        <button
          onClick={() => setEditing(!editing)}
          style={{
            padding: '2px 8px', borderRadius: 4, border: 'none',
            background: editing ? GREEN : '#1a1a1a',
            color: editing ? '#000000' : '#666666',
            fontSize: 9, fontWeight: 700, cursor: 'pointer',
          }}
        >{editing ? 'Done' : 'Edit'}</button>
      </div>
      <div style={{ fontSize: 13, fontWeight: 600 }}>{data.label as string}</div>

      {!editing ? (
        <div
          onClick={() => setEditing(true)}
          style={{ fontSize: 11, color: '#888888', marginTop: 2, cursor: 'pointer' }}
          title="Click to edit"
        >{data.detail as string}</div>
      ) : (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {paramKeys.map(key => (
            <div key={key}>
              <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>{paramLabels[key] || key}</div>
              {key === 'comparator' ? (
                <select
                  value={values[key]}
                  onChange={e => updateValue(key, e.target.value)}
                  style={{
                    width: '100%', padding: '6px 8px', borderRadius: 6,
                    background: '#000000', border: '1px solid #1a1a1a',
                    color: '#e2e8f0', fontSize: 13, outline: 'none',
                  }}
                >
                  {['>', '<', '>=', '<=', '==', '!='].map(op => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              ) : key === 'expected' || key === 'boolean' ? (
                <select
                  value={values[key]}
                  onChange={e => updateValue(key, e.target.value)}
                  style={{
                    width: '100%', padding: '6px 8px', borderRadius: 6,
                    background: '#000000', border: '1px solid #1a1a1a',
                    color: '#e2e8f0', fontSize: 13, outline: 'none',
                  }}
                >
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              ) : key === 'direction' ? (
                <select
                  value={values[key]}
                  onChange={e => updateValue(key, e.target.value)}
                  style={{
                    width: '100%', padding: '6px 8px', borderRadius: 6,
                    background: '#000000', border: '1px solid #1a1a1a',
                    color: '#e2e8f0', fontSize: 13, outline: 'none',
                  }}
                >
                  <option value="up">Up</option>
                  <option value="down">Down</option>
                </select>
              ) : (
                <input
                  value={values[key]}
                  onChange={e => updateValue(key, e.target.value)}
                  style={{
                    width: '100%', padding: '6px 8px', borderRadius: 6,
                    background: '#000000', border: '1px solid #1a1a1a',
                    color: '#e2e8f0', fontSize: 14, fontWeight: 600, outline: 'none',
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
      <Handle type="source" position={Position.Right} style={{ background: GREEN }} />
    </div>
  )
}

function OperatorNode({ data }: NodeProps) {
  const [op, setOp] = useState<string>((data.label as string) || 'AND')

  const handleToggle = () => {
    const next = op === 'AND' ? 'OR' : 'AND'
    setOp(next)
    if (data.onLabelChange) {
      (data.onLabelChange as (l: string) => void)(next)
    }
  }

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${BLUE}`,
      borderRadius: 10,
      padding: '10px 16px',
      minWidth: 60,
      textAlign: 'center',
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: BLUE }} />
      <div
        onClick={handleToggle}
        style={{ fontSize: 14, fontWeight: 800, color: BLUE, cursor: 'pointer', userSelect: 'none' }}
        title="Click to toggle AND/OR"
      >{op}</div>
      <Handle type="source" position={Position.Right} style={{ background: BLUE }} />
    </div>
  )
}

function NotNode({ data }: NodeProps) {
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${RED}`,
      borderRadius: 10,
      padding: '10px 16px',
      minWidth: 60,
      textAlign: 'center',
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: RED }} />
      <div style={{ fontSize: 14, fontWeight: 800, color: RED }}>NOT</div>
      <div style={{ fontSize: 9, color: '#666666', marginTop: 2 }}>Inverts</div>
      <Handle type="source" position={Position.Right} style={{ background: RED }} />
    </div>
  )
}

function IfElseNode({ data }: NodeProps) {
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${PURPLE}`,
      borderRadius: 10,
      padding: '10px 16px',
      minWidth: 100,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: PURPLE }} />
      <div style={{ fontSize: 12, fontWeight: 800, color: PURPLE, textAlign: 'center' }}>IF / ELSE</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 10 }}>
        <span style={{ color: GREEN }}>TRUE</span>
        <span style={{ color: RED }}>FALSE</span>
      </div>
      <Handle type="source" position={Position.Right} id="true" style={{ background: GREEN, top: '35%' }} />
      <Handle type="source" position={Position.Right} id="false" style={{ background: RED, top: '75%' }} />
    </div>
  )
}

function ActionNode({ data }: NodeProps) {
  const isSell = (data.actionType as string) === 'sell' || (data.actionCategory as string) === 'sell'
  const sellPct = (data.sellPercent as number) || 100
  const customAmount = (data.customAmount as string) || ''

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${PURPLE}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 140,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: PURPLE }} />
      <div style={{ fontSize: 10, color: PURPLE, fontWeight: 700, marginBottom: 4 }}>THEN</div>
      <div style={{ fontSize: 13, fontWeight: 600 }}>
        {data.label as string}{isSell ? ` ${sellPct}%` : ''}
      </div>
      {isSell && customAmount ? (
        <div style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>${customAmount}</div>
      ) : (
        <div style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>{data.detail as string}</div>
      )}
      <Handle type="source" position={Position.Right} style={{ background: PURPLE }} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  New node types: Monitor, LoopBack, Stop, TakeProfit, StopLoss      */
/* ------------------------------------------------------------------ */

function MonitorNode({ data }: NodeProps) {
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${ORANGE}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 180,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: ORANGE }} />
      <div style={{ fontSize: 10, color: ORANGE, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
        <EyeIcon size={14} /> MONITOR
      </div>
      <div style={{ fontSize: 13, fontWeight: 600 }}>{(data.label as string) || 'Watching position...'}</div>
      <div style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>
        {(data.detail as string) || 'Entry price tracked'}
      </div>
      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
        <span style={{ color: GREEN }}>Take Profit {'\u2197'}</span>
        <span style={{ color: RED }}>Stop Loss {'\u2198'}</span>
      </div>
      <Handle type="source" position={Position.Right} id="tp" style={{ background: GREEN, top: '35%' }} />
      <Handle type="source" position={Position.Right} id="sl" style={{ background: RED, top: '75%' }} />
    </div>
  )
}

function LoopBackNode({ data }: NodeProps) {
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px dashed ${GREEN}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 170,
      color: '#e2e8f0',
      textAlign: 'center',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: GOLD }} />
      <div style={{ marginBottom: 4, display: 'flex', justifyContent: 'center' }}><LoopIcon size={22} /></div>
      <div style={{ fontSize: 12, fontWeight: 700, color: GOLD }}>
        {(data.label as string) || 'Loop Back'}
      </div>
      <div style={{ fontSize: 10, color: '#888888', marginTop: 2 }}>
        Loop back & wait for re-entry
      </div>
      <Handle type="source" position={Position.Right} style={{ background: GOLD }} />
    </div>
  )
}

function StopNode({ data }: NodeProps) {
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${RED}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 130,
      color: '#e2e8f0',
      textAlign: 'center',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: RED }} />
      <div style={{ marginBottom: 4, display: 'flex', justifyContent: 'center' }}><StopIcon size={20} /></div>
      <div style={{ fontSize: 13, fontWeight: 700, color: RED }}>
        {(data.label as string) || 'Stop Bot'}
      </div>
    </div>
  )
}

function TakeProfitNode({ data }: NodeProps) {
  const [pct, setPct] = useState<string>((data.percent as string) || '20')
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${GREEN}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 160,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: GREEN }} />
      <div style={{ fontSize: 10, color: GREEN, fontWeight: 700, marginBottom: 4 }}>IF PROFIT</div>
      <div style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><BarChartIcon size={14} /> Take Profit</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
        <span style={{ fontSize: 11, color: '#888888' }}>+</span>
        <input
          value={pct}
          onChange={e => {
            setPct(e.target.value)
            if (data.onDetailChange) {
              (data.onDetailChange as (d: string) => void)(`+${e.target.value}%`)
            }
          }}
          style={{
            width: 50, background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
            padding: '4px 6px', fontSize: 12, color: GREEN, fontWeight: 700, outline: 'none', textAlign: 'center',
          }}
        />
        <span style={{ fontSize: 11, color: '#888888' }}>%</span>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: GREEN }} />
    </div>
  )
}

function StopLossNode({ data }: NodeProps) {
  const [pct, setPct] = useState<string>((data.percent as string) || '10')
  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${RED}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 160,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: RED }} />
      <div style={{ fontSize: 10, color: RED, fontWeight: 700, marginBottom: 4 }}>IF LOSS</div>
      <div style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}><StopSignIcon size={14} /> Stop Loss</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
        <span style={{ fontSize: 11, color: '#888888' }}>-</span>
        <input
          value={pct}
          onChange={e => {
            setPct(e.target.value)
            if (data.onDetailChange) {
              (data.onDetailChange as (d: string) => void)(`-${e.target.value}%`)
            }
          }}
          style={{
            width: 50, background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
            padding: '4px 6px', fontSize: 12, color: RED, fontWeight: 700, outline: 'none', textAlign: 'center',
          }}
        />
        <span style={{ fontSize: 11, color: '#888888' }}>%</span>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: RED }} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  New specialized node components                                    */
/* ------------------------------------------------------------------ */

function DCANode({ data }: NodeProps) {
  const [triggerDrop, setTriggerDrop] = useState<string>((data.dcaTriggerDrop as string) || '10')
  const [dcaAmount, setDcaAmount] = useState<string>((data.dcaPercent as string) || '20')
  const [maxCount, setMaxCount] = useState<string>((data.maxDcaCount as string) || '3')
  const currentCount = (data.currentDcaCount as number) || 0

  const fieldStyle: CSSProperties = {
    width: '100%', background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
    padding: '4px 6px', fontSize: 11, color: '#e2e8f0', outline: 'none',
  }

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${GREEN}`,
      borderRadius: 10,
      padding: '12px 14px',
      minWidth: 200,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: GREEN }} />
      <div style={{ fontSize: 10, color: GREEN, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
        <DCAIcon size={14} /> DCA BUY
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>DCA Trigger % Drop</div>
          <input value={triggerDrop} onChange={e => { setTriggerDrop(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('dcaTriggerDrop', e.target.value) }} style={fieldStyle} />
        </div>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>DCA Amount % of Capital</div>
          <input value={dcaAmount} onChange={e => { setDcaAmount(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('dcaPercent', e.target.value) }} style={fieldStyle} />
        </div>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>Max DCA Count</div>
          <input value={maxCount} onChange={e => { setMaxCount(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('maxDcaCount', e.target.value) }} style={fieldStyle} />
        </div>
        <div style={{ fontSize: 11, color: GOLD, fontWeight: 600, textAlign: 'center', marginTop: 4 }}>
          {currentCount} / {maxCount} DCAs
        </div>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: GREEN }} />
    </div>
  )
}

function RebuyDipNode({ data }: NodeProps) {
  const [dipPct, setDipPct] = useState<string>((data.dipPercent as string) || '20')
  const [rebuyPct, setRebuyPct] = useState<string>((data.rebuyPercent as string) || '20')
  const [maxRebuys, setMaxRebuys] = useState<string>((data.maxRebuys as string) || '3')
  const [cooldown, setCooldown] = useState<string>((data.cooldownMinutes as string) || '30')

  const fieldStyle: CSSProperties = {
    width: '100%', background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
    padding: '4px 6px', fontSize: 11, color: '#e2e8f0', outline: 'none',
  }

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${BLUE}`,
      borderRadius: 10,
      padding: '12px 14px',
      minWidth: 200,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: BLUE }} />
      <div style={{ fontSize: 10, color: BLUE, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
        <ChartDownIcon size={14} /> REBUY DIP
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>Dip % to Trigger</div>
          <input value={dipPct} onChange={e => { setDipPct(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('dipPercent', e.target.value) }} style={fieldStyle} />
        </div>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>Rebuy % of Capital</div>
          <input value={rebuyPct} onChange={e => { setRebuyPct(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('rebuyPercent', e.target.value) }} style={fieldStyle} />
        </div>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>Max Rebuys</div>
          <input value={maxRebuys} onChange={e => { setMaxRebuys(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('maxRebuys', e.target.value) }} style={fieldStyle} />
        </div>
        <div>
          <div style={{ fontSize: 9, color: '#666666', marginBottom: 2 }}>Cooldown (min)</div>
          <input value={cooldown} onChange={e => { setCooldown(e.target.value); if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('cooldownMinutes', e.target.value) }} style={fieldStyle} />
        </div>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: BLUE }} />
    </div>
  )
}

function ProfitLadderNode({ data }: NodeProps) {
  const [levels, setLevels] = useState<Array<{ target: string; sell: string }>>(() => {
    if (data.levels && Array.isArray(data.levels)) return data.levels as Array<{ target: string; sell: string }>
    return [
      { target: '25', sell: '25' },
      { target: '50', sell: '25' },
      { target: '100', sell: '50' },
    ]
  })

  const updateLevel = (idx: number, field: 'target' | 'sell', val: string) => {
    setLevels(prev => {
      const next = prev.map((l, i) => i === idx ? { ...l, [field]: val } : l)
      if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('levels', JSON.stringify(next))
      return next
    })
  }

  const addLevel = () => {
    setLevels(prev => {
      const next = [...prev, { target: '150', sell: '25' }]
      if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('levels', JSON.stringify(next))
      return next
    })
  }

  const removeLevel = (idx: number) => {
    setLevels(prev => {
      const next = prev.filter((_, i) => i !== idx)
      if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('levels', JSON.stringify(next))
      return next
    })
  }

  const fieldStyle: CSSProperties = {
    width: 44, background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
    padding: '3px 4px', fontSize: 11, color: '#e2e8f0', outline: 'none', textAlign: 'center',
  }

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${TEAL}`,
      borderRadius: 10,
      padding: '12px 14px',
      minWidth: 220,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: TEAL }} />
      <div style={{ fontSize: 10, color: TEAL, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
        <LadderIcon size={14} /> PROFIT LADDER
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', gap: 4, fontSize: 9, color: '#666666' }}>
          <span style={{ width: 44, textAlign: 'center' }}>Target%</span>
          <span style={{ width: 8 }}></span>
          <span style={{ width: 44, textAlign: 'center' }}>Sell%</span>
        </div>
        {levels.map((level, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 10, color: TEAL, fontWeight: 600, width: 14 }}>{idx + 1}.</span>
            <input value={level.target} onChange={e => updateLevel(idx, 'target', e.target.value)} style={fieldStyle} />
            <span style={{ fontSize: 10, color: '#666666' }}>{'\u2192'}</span>
            <input value={level.sell} onChange={e => updateLevel(idx, 'sell', e.target.value)} style={fieldStyle} />
            <span style={{ fontSize: 9, color: '#666666' }}>%</span>
            {levels.length > 1 && (
              <button
                onClick={() => removeLevel(idx)}
                style={{ background: 'none', border: 'none', color: '#666666', cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
              >x</button>
            )}
          </div>
        ))}
      </div>
      <button
        onClick={addLevel}
        style={{
          marginTop: 6, width: '100%', padding: '4px 0', borderRadius: 4,
          background: `${TEAL}15`, border: `1px solid ${TEAL}40`, color: TEAL,
          fontSize: 10, fontWeight: 600, cursor: 'pointer',
        }}
      >+ Add Level</button>
      <Handle type="source" position={Position.Right} style={{ background: TEAL }} />
    </div>
  )
}

function RiskControlNode({ data }: NodeProps) {
  const fields = [
    { key: 'maxTradeSize', label: 'Max Trade Size ($)', default: '1000' },
    { key: 'maxPositionSize', label: 'Max Position Size ($)', default: '5000' },
    { key: 'maxDailyLoss', label: 'Max Daily Loss ($)', default: '500' },
    { key: 'maxOpenPositions', label: 'Max Open Positions', default: '5' },
    { key: 'maxTradesPerDay', label: 'Max Trades/Day', default: '10' },
    { key: 'maxGasSpend', label: 'Max Gas Spend ($)', default: '50' },
  ]

  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {}
    fields.forEach(f => { v[f.key] = (data[f.key] as string) || f.default })
    return v
  })

  const updateField = (key: string, val: string) => {
    setValues(prev => {
      const next = { ...prev, [key]: val }
      if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)(key, val)
      return next
    })
  }

  const fieldStyle: CSSProperties = {
    width: '100%', background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
    padding: '4px 6px', fontSize: 11, color: '#e2e8f0', outline: 'none',
  }

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${RED}`,
      borderRadius: 10,
      padding: '12px 14px',
      minWidth: 200,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: RED }} />
      <div style={{ fontSize: 10, color: RED, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
        <RiskControlIcon size={14} /> RISK CONTROL
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {fields.map(f => (
          <div key={f.key}>
            <div style={{ fontSize: 9, color: '#666666', marginBottom: 1 }}>{f.label}</div>
            <input value={values[f.key]} onChange={e => updateField(f.key, e.target.value)} style={fieldStyle} />
          </div>
        ))}
      </div>
      <Handle type="source" position={Position.Right} style={{ background: RED }} />
    </div>
  )
}

function MultiTokenNode({ data }: NodeProps) {
  const scopeOptions = ['Current Token', '3 Tokens', '5 Tokens', '10 Tokens', 'Custom Basket', 'Watchlist']
  const [scope, setScope] = useState<string>((data.scope as string) || 'Current Token')

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${PINK}`,
      borderRadius: 10,
      padding: '12px 14px',
      minWidth: 200,
      color: '#e2e8f0',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: PINK }} />
      <div style={{ fontSize: 10, color: PINK, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
        <MultiTokenIcon size={14} /> APPLY SCOPE
      </div>
      <select
        value={scope}
        onChange={e => {
          setScope(e.target.value)
          if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('scope', e.target.value)
        }}
        style={{
          width: '100%', padding: '6px 8px', borderRadius: 6,
          background: '#000000', border: '1px solid #1a1a1a',
          color: '#e2e8f0', fontSize: 12, outline: 'none',
        }}
      >
        {scopeOptions.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <div style={{ fontSize: 9, color: '#666666', marginTop: 6, lineHeight: 1.4 }}>
        Each token maintains own position, PnL, DCA count
      </div>
      <Handle type="source" position={Position.Right} style={{ background: PINK }} />
    </div>
  )
}

function WaitNode({ data }: NodeProps) {
  const [minutes, setMinutes] = useState<string>((data.waitMinutes as string) || '30')

  return (
    <div style={{
      background: '#0a0a0a',
      border: `2px solid ${GOLD}`,
      borderRadius: 10,
      padding: '10px 14px',
      minWidth: 140,
      color: '#e2e8f0',
      textAlign: 'center',
      position: 'relative',
    }}>
      <NodeDeleteBtn onDelete={data.onDelete as (() => void) | undefined} />
      <Handle type="target" position={Position.Left} style={{ background: GOLD }} />
      <div style={{ marginBottom: 4, display: 'flex', justifyContent: 'center' }}><ClockIcon size={20} /></div>
      <div style={{ fontSize: 12, fontWeight: 700, color: GOLD }}>WAIT</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 6 }}>
        <input
          value={minutes}
          onChange={e => {
            setMinutes(e.target.value)
            if (data.onParamChange) (data.onParamChange as (k: string, v: string) => void)('waitMinutes', e.target.value)
          }}
          style={{
            width: 50, background: '#000000', border: '1px solid #1a1a1a', borderRadius: 4,
            padding: '4px 6px', fontSize: 12, color: GOLD, fontWeight: 700, outline: 'none', textAlign: 'center',
          }}
        />
        <span style={{ fontSize: 10, color: '#666666' }}>min</span>
      </div>
      <Handle type="source" position={Position.Right} style={{ background: GOLD }} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Template strategies                                                */
/* ------------------------------------------------------------------ */

interface TemplateStrategy {
  name: string
  icon: ReactNode
  desc: string
  signalCount: number
  color: string
  nodes: Node[]
  edges: Edge[]
  description: string
}

function makeEdge(src: string, tgt: string): Edge {
  return {
    id: `e-${src}-${tgt}`,
    source: src,
    target: tgt,
    animated: true,
    style: { stroke: '#1a1a1a', strokeDasharray: '6 3' },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#1a1a1a' },
  }
}

const defaultNodes: Node[] = [
  { id: 'c1', type: 'conditionNode', position: { x: 50, y: 80 }, data: { label: 'Smart Money Buy', detail: 'count >= 3, within 30m', signalId: 'smart_money_buy' } },
  { id: 'op1', type: 'operatorNode', position: { x: 300, y: 90 }, data: { label: 'AND' } },
  { id: 'c2', type: 'conditionNode', position: { x: 50, y: 200 }, data: { label: 'Wallet Score', detail: '> 80', signalId: 'wallet_score' } },
  { id: 'op2', type: 'operatorNode', position: { x: 300, y: 210 }, data: { label: 'AND' } },
  { id: 'c3', type: 'conditionNode', position: { x: 50, y: 320 }, data: { label: 'Risk Score', detail: '< 30', signalId: 'risk_score' } },
  { id: 'a1', type: 'actionNode', position: { x: 500, y: 150 }, data: { label: 'Buy', detail: '$500 max', actionType: 'buy' } },
]

const defaultEdges: Edge[] = [
  makeEdge('c1', 'op1'),
  makeEdge('c2', 'op1'),
  makeEdge('op1', 'op2'),
  makeEdge('c3', 'op2'),
  makeEdge('op2', 'a1'),
]

const templates: TemplateStrategy[] = [
  {
    name: 'Smart Money Hunter',
    icon: <BrainIcon size={22} />,
    desc: 'Follow top wallet moves with safety checks',
    signalCount: 4,
    color: GREEN,
    nodes: defaultNodes,
    edges: defaultEdges,
    description: 'When 3+ smart money wallets buy a token and wallet score is above 80 with low risk, execute a buy up to $500.',
  },
  {
    name: 'Meme Coin Hunter',
    icon: <RocketIcon size={22} />,
    desc: 'Catch trending memes early with social signals',
    signalCount: 5,
    color: ORANGE,
    nodes: [
      { id: 'c1', type: 'conditionNode', position: { x: 50, y: 80 }, data: { label: 'Social Surge', detail: '>= 200%', signalId: 'social_surge' } },
      { id: 'op1', type: 'operatorNode', position: { x: 300, y: 90 }, data: { label: 'AND' } },
      { id: 'c2', type: 'conditionNode', position: { x: 50, y: 200 }, data: { label: 'Volume Spike', detail: '>= 5x, within 15m', signalId: 'volume_spike' } },
      { id: 'op2', type: 'operatorNode', position: { x: 300, y: 210 }, data: { label: 'AND' } },
      { id: 'c3', type: 'conditionNode', position: { x: 50, y: 320 }, data: { label: 'Honeypot Risk', detail: '= false', signalId: 'honeypot_risk' } },
      { id: 'a1', type: 'actionNode', position: { x: 500, y: 150 }, data: { label: 'Market Buy', detail: '$200 max', actionType: 'buy' } },
    ],
    edges: [makeEdge('c1', 'op1'), makeEdge('c2', 'op1'), makeEdge('op1', 'op2'), makeEdge('c3', 'op2'), makeEdge('op2', 'a1')],
    description: 'When social mentions surge 200%+ and volume spikes 5x with no honeypot, buy up to $200.',
  },
  {
    name: 'Rug Protection',
    icon: <ShieldIcon size={22} />,
    desc: 'Sell immediately on safety red flags',
    signalCount: 4,
    color: RED,
    nodes: [
      { id: 'c1', type: 'conditionNode', position: { x: 50, y: 80 }, data: { label: 'Developer Selling', detail: '= true', signalId: 'developer_selling' } },
      { id: 'op1', type: 'operatorNode', position: { x: 280, y: 140 }, data: { label: 'OR' } },
      { id: 'c2', type: 'conditionNode', position: { x: 50, y: 200 }, data: { label: 'Liquidity Removed', detail: '= true', signalId: 'liquidity_removed' } },
      { id: 'c3', type: 'conditionNode', position: { x: 50, y: 320 }, data: { label: 'Rug Probability', detail: '> 60', signalId: 'rug_probability' } },
      { id: 'a1', type: 'actionNode', position: { x: 480, y: 140 }, data: { label: 'Emergency Exit', detail: 'Sell all immediately', actionType: 'sell', sellPercent: 100 } },
    ],
    edges: [makeEdge('c1', 'op1'), makeEdge('c2', 'op1'), makeEdge('c3', 'op1'), makeEdge('op1', 'a1')],
    description: 'If developer sells, LP removed, or rug probability high, emergency exit all holdings.',
  },
  {
    name: 'Breakout Sniper',
    icon: <TargetIcon size={22} />,
    desc: 'Enter on price breakouts with volume confirmation',
    signalCount: 4,
    color: BLUE,
    nodes: [
      { id: 'c1', type: 'conditionNode', position: { x: 50, y: 80 }, data: { label: 'Breakout', detail: '>= 5% in 30m', signalId: 'breakout' } },
      { id: 'op1', type: 'operatorNode', position: { x: 300, y: 90 }, data: { label: 'AND' } },
      { id: 'c2', type: 'conditionNode', position: { x: 50, y: 200 }, data: { label: 'Volume Spike', detail: '>= 3x in 30m', signalId: 'volume_spike' } },
      { id: 'op2', type: 'operatorNode', position: { x: 300, y: 210 }, data: { label: 'AND' } },
      { id: 'c3', type: 'conditionNode', position: { x: 50, y: 320 }, data: { label: 'RSI', detail: '< 80', signalId: 'rsi' } },
      { id: 'a1', type: 'actionNode', position: { x: 500, y: 150 }, data: { label: 'Market Buy', detail: '$300 max', actionType: 'buy' } },
    ],
    edges: [makeEdge('c1', 'op1'), makeEdge('c2', 'op1'), makeEdge('op1', 'op2'), makeEdge('c3', 'op2'), makeEdge('op2', 'a1')],
    description: 'When price breaks out 5%+ in 30 minutes with 3x volume and RSI below 80, buy up to $300.',
  },
  {
    name: 'Dip Buyer',
    icon: <ChartDownIcon size={22} />,
    desc: 'Buy quality tokens on dips with whale confirmation',
    signalCount: 4,
    color: '#9945ff',
    nodes: [
      { id: 'c1', type: 'conditionNode', position: { x: 50, y: 80 }, data: { label: 'Whale Buy', detail: '>= $50K in 60m', signalId: 'whale_buy' } },
      { id: 'op1', type: 'operatorNode', position: { x: 300, y: 90 }, data: { label: 'AND' } },
      { id: 'c2', type: 'conditionNode', position: { x: 50, y: 200 }, data: { label: 'Support Bounce', detail: '>= 3% in 30m', signalId: 'support_bounce' } },
      { id: 'op2', type: 'operatorNode', position: { x: 300, y: 210 }, data: { label: 'AND' } },
      { id: 'c3', type: 'conditionNode', position: { x: 50, y: 320 }, data: { label: 'Liquidity Increase', detail: '>= 20% in 60m', signalId: 'liquidity_increase' } },
      { id: 'a1', type: 'actionNode', position: { x: 500, y: 150 }, data: { label: 'DCA Buy', detail: '$1000 max', actionType: 'buy' } },
    ],
    edges: [makeEdge('c1', 'op1'), makeEdge('c2', 'op1'), makeEdge('op1', 'op2'), makeEdge('c3', 'op2'), makeEdge('op2', 'a1')],
    description: 'When whales buy with support bounce and growing liquidity, DCA buy up to $1000.',
  },
  {
    name: 'Loop: Buy & Monitor',
    icon: <LoopIcon size={22} />,
    desc: 'Buy, monitor position, sell portions, loop back',
    signalCount: 6,
    color: GOLD,
    nodes: [
      { id: 'c1', type: 'conditionNode', position: { x: 50, y: 120 }, data: { label: 'Whale Buy', detail: '>= $50K in 60m', signalId: 'whale_buy' } },
      { id: 'a1', type: 'actionNode', position: { x: 280, y: 120 }, data: { label: 'Market Buy', detail: '$500 max', actionType: 'buy' } },
      { id: 'm1', type: 'monitorNode', position: { x: 480, y: 100 }, data: { label: 'Monitor Position', detail: 'Watching P&L' } },
      { id: 'tp1', type: 'takeProfitNode', position: { x: 700, y: 30 }, data: { label: 'Take Profit', detail: '+20%', percent: '20' } },
      { id: 'sl1', type: 'stopLossNode', position: { x: 700, y: 200 }, data: { label: 'Stop Loss', detail: '-10%', percent: '10' } },
      { id: 'a2', type: 'actionNode', position: { x: 920, y: 30 }, data: { label: 'Sell 50%', detail: '50%', actionType: 'sell', sellPercent: 50 } },
      { id: 'loop1', type: 'loopBackNode', position: { x: 1100, y: 30 }, data: { label: 'Loop Back' } },
      { id: 'a3', type: 'actionNode', position: { x: 920, y: 200 }, data: { label: 'Sell All', detail: 'All', actionType: 'sell', sellPercent: 100 } },
      { id: 'stop1', type: 'stopNode', position: { x: 1100, y: 200 }, data: { label: 'Stop Bot' } },
    ],
    edges: [
      makeEdge('c1', 'a1'),
      makeEdge('a1', 'm1'),
      { id: 'e-m1-tp1', source: 'm1', sourceHandle: 'tp', target: 'tp1', animated: true, style: { stroke: GREEN, strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: GREEN } },
      { id: 'e-m1-sl1', source: 'm1', sourceHandle: 'sl', target: 'sl1', animated: true, style: { stroke: RED, strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: RED } },
      makeEdge('tp1', 'a2'),
      makeEdge('sl1', 'a3'),
      makeEdge('a3', 'stop1'),
      { id: 'e-loop1-m1', source: 'loop1', target: 'm1', animated: true, style: { stroke: GOLD, strokeDasharray: '5 5', strokeWidth: 2 }, markerEnd: { type: MarkerType.ArrowClosed, color: GOLD } },
      makeEdge('a2', 'loop1'),
    ],
    description: 'Buy on whale signal, monitor position. Take profit at +20% (sell 50%, loop back to monitor). Stop loss at -10% (sell all, stop).',
  },
]

/* ------------------------------------------------------------------ */
/*  Code-view generation (legacy text)                                 */
/* ------------------------------------------------------------------ */

function nodesToCode(nodes: Node[], _edges: Edge[]): string {
  const conditions = nodes.filter(n => n.type === 'conditionNode')
  const actionNodes = nodes.filter(n => n.type === 'actionNode')
  const operators = nodes.filter(n => n.type === 'operatorNode')
  const monitors = nodes.filter(n => n.type === 'monitorNode')
  const loops = nodes.filter(n => n.type === 'loopBackNode')
  const stops = nodes.filter(n => n.type === 'stopNode')
  const tps = nodes.filter(n => n.type === 'takeProfitNode')
  const sls = nodes.filter(n => n.type === 'stopLossNode')

  const lines: string[] = []
  conditions.forEach((c, i) => {
    const prefix = i === 0 ? 'IF' : (operators[i - 1]?.data?.label ?? 'AND')
    lines.push(`${prefix} ${c.data.label} ${c.data.detail}`)
  })
  actionNodes.forEach(a => {
    const sellInfo = a.data.sellPercent ? ` (${a.data.sellPercent}%)` : ''
    lines.push(`THEN ${a.data.label}${sellInfo} ${a.data.detail}`)
  })
  monitors.forEach(m => {
    lines.push(`MONITOR ${m.data.label || 'Position'}`)
  })
  tps.forEach(t => {
    lines.push(`TAKE_PROFIT ${t.data.detail || '+20%'}`)
  })
  sls.forEach(s => {
    lines.push(`STOP_LOSS ${s.data.detail || '-10%'}`)
  })
  loops.forEach(() => {
    lines.push('LOOP_BACK')
  })
  stops.forEach(() => {
    lines.push('STOP')
  })
  return lines.join('\n')
}

function codeToNodes(code: string): { nodes: Node[]; edges: Edge[] } {
  const lines = code.split('\n').filter(l => l.trim())
  const nodes: Node[] = []
  const edges: Edge[] = []
  let y = 80
  let condCount = 0
  let opCount = 0

  for (const line of lines) {
    const trimmed = line.trim()
    if (trimmed.startsWith('THEN')) {
      const rest = trimmed.slice(5).trim()
      const parts = rest.split(' ')
      const actionLabel = parts[0] || 'buy'
      const actionDetail = parts.slice(1).join(' ') || ''
      const nodeId = `a${nodes.length}`
      nodes.push({
        id: nodeId,
        type: 'actionNode',
        position: { x: 500, y: 150 },
        data: { label: actionLabel, detail: actionDetail, actionType: actionLabel.toLowerCase() },
      })
      if (nodes.length > 1) {
        const prev = nodes[nodes.length - 2]
        edges.push(makeEdge(prev.id, nodeId))
      }
    } else if (trimmed.startsWith('MONITOR')) {
      const nodeId = `mon${nodes.length}`
      nodes.push({
        id: nodeId,
        type: 'monitorNode',
        position: { x: 500, y },
        data: { label: 'Monitor Position', detail: 'Watching P&L' },
      })
      y += 120
    } else if (trimmed.startsWith('TAKE_PROFIT')) {
      const pctMatch = trimmed.match(/[+-]?(\d+)/)
      const nodeId = `tp${nodes.length}`
      nodes.push({
        id: nodeId,
        type: 'takeProfitNode',
        position: { x: 700, y },
        data: { label: 'Take Profit', detail: pctMatch ? `+${pctMatch[1]}%` : '+20%', percent: pctMatch?.[1] || '20' },
      })
      y += 120
    } else if (trimmed.startsWith('STOP_LOSS')) {
      const pctMatch = trimmed.match(/[+-]?(\d+)/)
      const nodeId = `sl${nodes.length}`
      nodes.push({
        id: nodeId,
        type: 'stopLossNode',
        position: { x: 700, y },
        data: { label: 'Stop Loss', detail: pctMatch ? `-${pctMatch[1]}%` : '-10%', percent: pctMatch?.[1] || '10' },
      })
      y += 120
    } else if (trimmed.startsWith('LOOP_BACK')) {
      const nodeId = `loop${nodes.length}`
      nodes.push({
        id: nodeId,
        type: 'loopBackNode',
        position: { x: 900, y },
        data: { label: 'Loop Back' },
      })
      y += 120
    } else if (trimmed.startsWith('STOP')) {
      const nodeId = `stop${nodes.length}`
      nodes.push({
        id: nodeId,
        type: 'stopNode',
        position: { x: 900, y },
        data: { label: 'Stop Bot' },
      })
      y += 120
    } else {
      let keyword = 'IF'
      let rest = trimmed
      for (const kw of ['IF', 'AND', 'OR']) {
        if (trimmed.startsWith(kw + ' ')) {
          keyword = kw
          rest = trimmed.slice(kw.length + 1).trim()
          break
        }
      }
      const signalMatch = allSignals.find(s => rest.startsWith(s.name))
      const signalName = signalMatch?.name ?? rest.split(' ')[0]
      const detail = signalMatch ? rest.slice(signalName.length).trim() : ''

      const condId = `c${condCount++}`
      nodes.push({
        id: condId,
        type: 'conditionNode',
        position: { x: 50, y },
        data: { label: signalName, detail, signalId: signalMatch?.id ?? '' },
      })

      if (condCount > 1) {
        const opId = `op${opCount++}`
        nodes.push({
          id: opId,
          type: 'operatorNode',
          position: { x: 300, y: y - 60 },
          data: { label: keyword === 'IF' ? 'AND' : keyword },
        })
        const prevCond = nodes.find(n => n.id === `c${condCount - 2}`)
        if (prevCond) edges.push(makeEdge(prevCond.id, opId))
        edges.push(makeEdge(condId, opId))
        if (opCount > 1) {
          const prevOp = nodes.find(n => n.id === `op${opCount - 2}`)
          if (prevOp) edges.push(makeEdge(prevOp.id, opId))
        }
      }
      y += 120
    }
  }

  const lastOp = nodes.filter(n => n.type === 'operatorNode').pop()
  const firstAction = nodes.find(n => n.type === 'actionNode')
  if (lastOp && firstAction) edges.push(makeEdge(lastOp.id, firstAction.id))

  return { nodes, edges }
}

/* ------------------------------------------------------------------ */
/*  JSON Strategy generation from graph                                */
/* ------------------------------------------------------------------ */

function generateStrategyJSON(nodes: Node[], edges: Edge[], chain: string): object {
  const conditions = nodes.filter(n => n.type === 'conditionNode')
  const actionNodes = nodes.filter(n => n.type === 'actionNode')
  const operators = nodes.filter(n => n.type === 'operatorNode')
  const dcaNodes = nodes.filter(n => n.type === 'dcaNode')
  const rebuyNodes = nodes.filter(n => n.type === 'rebuyDipNode')
  const ladderNodes = nodes.filter(n => n.type === 'profitLadderNode')
  const riskNodes = nodes.filter(n => n.type === 'riskControlNode')
  const tpNodes = nodes.filter(n => n.type === 'takeProfitNode')
  const slNodes = nodes.filter(n => n.type === 'stopLossNode')
  const loopNodes = nodes.filter(n => n.type === 'loopBackNode')
  const waitNodes = nodes.filter(n => n.type === 'waitNode')
  const multiTokenNodes = nodes.filter(n => n.type === 'multiTokenNode')

  // Determine dominant operator
  const opLabels = operators.map(o => (o.data.label as string) || 'AND')
  const dominantOp = opLabels.includes('OR') ? 'OR' : 'AND'

  // Build conditions array
  const condArr = conditions.map(c => ({
    signal: c.data.signalId || c.data.label,
    label: c.data.label,
    params: c.data.detail,
  }))

  // Determine entry action
  const buyAction = actionNodes.find(a =>
    (a.data.actionType as string) === 'buy' ||
    (a.data.label as string)?.toLowerCase().includes('buy')
  )
  const entryAction = buyAction ? (buyAction.data.label as string)?.toLowerCase().replace(/ /g, '_') || 'market_buy' : 'market_buy'
  const entryAmount = buyAction?.data.detail as string || '$500'

  // Build profit targets
  const profitTargets: Array<{ target: number; sellPercent: number }> = []
  if (ladderNodes.length > 0) {
    const lNode = ladderNodes[0]
    try {
      const levels = lNode.data.levels || [{ target: '25', sell: '25' }, { target: '50', sell: '25' }, { target: '100', sell: '50' }]
      ;(levels as Array<{ target: string; sell: string }>).forEach((l: { target: string; sell: string }) => {
        profitTargets.push({ target: Number(l.target) || 0, sellPercent: Number(l.sell) || 0 })
      })
    } catch { /* ignore */ }
  } else {
    tpNodes.forEach(tp => {
      const pct = Number((tp.data.percent as string) || '20')
      profitTargets.push({ target: pct, sellPercent: 50 })
    })
  }

  // Build DCA config
  let dca: object | undefined
  if (dcaNodes.length > 0) {
    const d = dcaNodes[0].data
    dca = {
      triggerPercent: Number(d.dcaTriggerDrop || '10'),
      amountPercent: Number(d.dcaPercent || '20'),
      maxCount: Number(d.maxDcaCount || '3'),
    }
  }

  // Build rebuy config
  let rebuys: object | undefined
  if (rebuyNodes.length > 0) {
    const r = rebuyNodes[0].data
    rebuys = {
      dipPercent: Number(r.dipPercent || '20'),
      rebuyPercent: Number(r.rebuyPercent || '20'),
      maxRebuys: Number(r.maxRebuys || '3'),
      cooldownMinutes: Number(r.cooldownMinutes || '30'),
    }
  }

  // Build risk config
  const risk: Record<string, number> = {}
  slNodes.forEach(sl => {
    risk.stopLoss = Number((sl.data.percent as string) || '10')
  })
  actionNodes.forEach(a => {
    if ((a.data.signalId as string) === 'trailing_stop') risk.trailingStop = Number(a.data.trailPercent || '5')
  })
  if (riskNodes.length > 0) {
    const rc = riskNodes[0].data
    if (rc.maxDailyLoss) risk.maxDailyLoss = Number(rc.maxDailyLoss)
    if (rc.maxTradeSize) risk.maxTradeSize = Number(rc.maxTradeSize)
    if (rc.maxPositionSize) risk.maxPositionSize = Number(rc.maxPositionSize)
    if (rc.maxOpenPositions) risk.maxOpenPositions = Number(rc.maxOpenPositions)
    if (rc.maxTradesPerDay) risk.maxTradesPerDay = Number(rc.maxTradesPerDay)
    if (rc.maxGasSpend) risk.maxGasSpend = Number(rc.maxGasSpend)
  }

  // Build loop config
  let loop: object | undefined
  if (loopNodes.length > 0) {
    loop = {
      enabled: true,
      maxCount: 10,
      exitConditions: slNodes.length > 0 ? ['stop_loss'] : [],
    }
  }

  // Build scope
  let scope: string | undefined
  if (multiTokenNodes.length > 0) {
    scope = (multiTokenNodes[0].data.scope as string) || 'Current Token'
  }

  // Build wait config
  let wait: object | undefined
  if (waitNodes.length > 0) {
    wait = { minutes: Number((waitNodes[0].data.waitMinutes as string) || '30') }
  }

  const result: Record<string, unknown> = {
    chain,
    token: '0x...',
  }

  if (scope) result.scope = scope

  result.entry = {
    conditions: condArr,
    operator: dominantOp,
    action: entryAction,
    amount: entryAmount,
  }

  if (profitTargets.length > 0) result.profitTargets = profitTargets
  if (rebuys) result.rebuys = rebuys
  if (dca) result.dca = dca
  if (Object.keys(risk).length > 0) result.risk = risk
  if (wait) result.wait = wait
  if (loop) result.loop = loop

  return result
}

/* ------------------------------------------------------------------ */
/*  JSON Syntax highlighted display                                    */
/* ------------------------------------------------------------------ */

function syntaxHighlight(json: string): string {
  return json.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = 'color: #e06c75' // number
      if (/^"/.test(match)) {
        if (/:$/.test(match)) {
          cls = 'color: #61afef' // key
        } else {
          cls = 'color: #98c379' // string
        }
      } else if (/true|false/.test(match)) {
        cls = 'color: #d19a66' // bool
      } else if (/null/.test(match)) {
        cls = 'color: #c678dd' // null
      }
      return `<span style="${cls}">${match}</span>`
    }
  )
}

/* ------------------------------------------------------------------ */
/*  AI prompt parser for loop strategies                               */
/* ------------------------------------------------------------------ */

const loopKeywords = /\b(loop|re-?enter|buy\s*back|cycle|repeat|monitor|watch\s*position)\b/i
const sellPartialPattern = /sell\s*(\d+)\s*%/i
const takeProfitPattern = /(?:take\s*profit|tp|profit)\s*(?:at\s*)?[+]?(\d+)\s*%/i
const stopLossPattern = /(?:stop\s*loss|sl|loss)\s*(?:at\s*)?[-]?(\d+)\s*%/i

function parsePromptToNodes(prompt: string): { nodes: Node[]; edges: Edge[] } | null {
  const hasLoop = loopKeywords.test(prompt)

  const lowerPrompt = prompt.toLowerCase()
  let triggerSignal: SignalDef = walletSignals[0]

  for (const sig of allSignals) {
    if (lowerPrompt.includes(sig.name.toLowerCase()) || lowerPrompt.includes(sig.id.replace(/_/g, ' '))) {
      triggerSignal = sig
      break
    }
  }
  if (lowerPrompt.includes('whale')) triggerSignal = walletSignals[1]
  if (lowerPrompt.includes('volume')) triggerSignal = marketSignals[1]
  if (lowerPrompt.includes('social') || lowerPrompt.includes('trend')) triggerSignal = socialSignals[0]
  if (lowerPrompt.includes('ema')) triggerSignal = trendSignals[0]
  if (lowerPrompt.includes('rsi')) triggerSignal = trendSignals[2]
  if (lowerPrompt.includes('macd')) triggerSignal = trendSignals[3]
  if (lowerPrompt.includes('breakout')) triggerSignal = trendSignals[6]

  const sellMatch = sellPartialPattern.exec(prompt)
  const tpMatch = takeProfitPattern.exec(prompt)
  const slMatch = stopLossPattern.exec(prompt)

  const sellPct = sellMatch ? parseInt(sellMatch[1]) : 50
  const tpPct = tpMatch ? tpMatch[1] : '20'
  const slPct = slMatch ? slMatch[1] : '10'

  if (hasLoop) {
    const paramStr = Object.entries(triggerSignal.params).map(([k, v]) => `${k}: ${v}`).join(', ')
    const nodes: Node[] = [
      { id: 'ai-c1', type: 'conditionNode', position: { x: 50, y: 120 }, data: { label: triggerSignal.name, detail: paramStr, signalId: triggerSignal.id } },
      { id: 'ai-a1', type: 'actionNode', position: { x: 280, y: 120 }, data: { label: 'Market Buy', detail: '$500 max', actionType: 'buy' } },
      { id: 'ai-m1', type: 'monitorNode', position: { x: 480, y: 100 }, data: { label: 'Monitor Position', detail: 'Watching P&L' } },
      { id: 'ai-tp1', type: 'takeProfitNode', position: { x: 700, y: 30 }, data: { label: 'Take Profit', detail: `+${tpPct}%`, percent: tpPct } },
      { id: 'ai-sl1', type: 'stopLossNode', position: { x: 700, y: 200 }, data: { label: 'Stop Loss', detail: `-${slPct}%`, percent: slPct } },
      { id: 'ai-a2', type: 'actionNode', position: { x: 920, y: 30 }, data: { label: `Sell ${sellPct}%`, detail: `${sellPct}%`, actionType: 'sell', sellPercent: sellPct } },
      { id: 'ai-loop1', type: 'loopBackNode', position: { x: 1100, y: 30 }, data: { label: 'Loop Back' } },
      { id: 'ai-a3', type: 'actionNode', position: { x: 920, y: 200 }, data: { label: 'Sell All', detail: 'All', actionType: 'sell', sellPercent: 100 } },
      { id: 'ai-stop1', type: 'stopNode', position: { x: 1100, y: 200 }, data: { label: 'Stop Bot' } },
    ]
    const edges: Edge[] = [
      makeEdge('ai-c1', 'ai-a1'),
      makeEdge('ai-a1', 'ai-m1'),
      { id: 'e-ai-m1-tp1', source: 'ai-m1', sourceHandle: 'tp', target: 'ai-tp1', animated: true, style: { stroke: GREEN, strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: GREEN } },
      { id: 'e-ai-m1-sl1', source: 'ai-m1', sourceHandle: 'sl', target: 'ai-sl1', animated: true, style: { stroke: RED, strokeWidth: 1.5 }, markerEnd: { type: MarkerType.ArrowClosed, color: RED } },
      makeEdge('ai-tp1', 'ai-a2'),
      makeEdge('ai-sl1', 'ai-a3'),
      makeEdge('ai-a3', 'ai-stop1'),
      makeEdge('ai-a2', 'ai-loop1'),
      { id: 'e-ai-loop1-m1', source: 'ai-loop1', target: 'ai-m1', animated: true, style: { stroke: GOLD, strokeDasharray: '5 5', strokeWidth: 2 }, markerEnd: { type: MarkerType.ArrowClosed, color: GOLD } },
    ]
    return { nodes, edges }
  }

  return null
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function Strategies() {
  return (
    <ReactFlowProvider>
      <StrategiesInner />
    </ReactFlowProvider>
  )
}

/* ------------------------------------------------------------------ */
/*  Quick Start preset bots                                            */
/* ------------------------------------------------------------------ */

const presetBots = [
  { id: 'scalp', name: 'Scalp Bot', desc: 'Quick in/out at target profit', icon: LightningIcon, color: GREEN,
    fields: ['token', 'chain', 'buyAmount', 'takeProfit', 'stopLoss'] as const },
  { id: 'dca', name: 'DCA Bot', desc: 'Buy dips, average down your entry', icon: DCAIcon, color: BLUE,
    fields: ['token', 'chain', 'buyAmount', 'dcaTrigger', 'dcaAmount', 'dcaDips', 'stopLoss'] as const },
  { id: 'copy', name: 'Copy Wallet', desc: 'Mirror a smart money wallet', icon: EyeIcon, color: PURPLE,
    fields: ['walletAddress', 'chain', 'buyAmount', 'matchPercent', 'stopLoss'] as const },
  { id: 'moon', name: 'Moon Bag', desc: 'Ladder out at multiple profit levels', icon: LadderIcon, color: GOLD,
    fields: ['token', 'chain', 'buyAmount', 'ladderLevels', 'stopLoss'] as const },
  { id: 'safety', name: 'Safety Bot', desc: 'Auto-exit if rug or whale dump', icon: ShieldIcon, color: RED,
    fields: ['token', 'chain', 'buyAmount', 'stopLoss'] as const },
]

/* ------------------------------------------------------------------ */
/*  Quick Field component                                              */
/* ------------------------------------------------------------------ */

function QuickField({ label, value, onChange, suffix, type = 'text', placeholder }: {
  label: string; value: string; onChange: (v: string) => void; suffix?: string; type?: string; placeholder?: string
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888888', marginBottom: 6 }}>{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input type={type} value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            flex: 1, padding: '10px 14px', borderRadius: 8, border: '1px solid #1a1a1a',
            background: '#000000', color: '#e2e8f0', fontSize: 14, outline: 'none',
          }} />
        {suffix && <span style={{ fontSize: 13, color: '#888888', fontWeight: 600 }}>{suffix}</span>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Coach Option component                                             */
/* ------------------------------------------------------------------ */

function CoachOption({ label, desc, selected, onClick, color = '#00d4aa' }: {
  label: string; desc?: string; selected: boolean; onClick: () => void; color?: string
}) {
  return (
    <button onClick={onClick} style={{
      width: '100%', textAlign: 'left', padding: '14px 18px', borderRadius: 10,
      border: selected ? `2px solid ${color}` : '1px solid #1a1a1a',
      background: selected ? `${color}10` : '#0a0a0a',
      cursor: 'pointer', marginBottom: 8, transition: 'all 0.15s',
    }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: selected ? color : '#e2e8f0' }}>{label}</div>
      {desc && <div style={{ fontSize: 12, color: '#888888', marginTop: 2 }}>{desc}</div>}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/*  Coach → Strategy IR conversion                                     */
/* ------------------------------------------------------------------ */

function coachToStrategy(answers: {
  token: string; chain: string; buyTrigger: string; buyAmount: string;
  sellStrategy: string; sellAmount: string; riskStrategy: string;
  loopEnabled: boolean; maxLoops: string; maxDailyLoss: string;
  buyTriggers: string[]; triggerLogic: 'AND' | 'OR';
  rsiThreshold: string; emaFast: string; emaSlow: string; volumeMultiple: string;
  buyType: string; limitPrice: string; scaleIntervals: string; scalePercent: string;
  sellLadder: { target: string; sell: string }[]; trailingStopPct: string;
  stopLossPct: string; dcaEnabled: boolean; dcaTrigger: string; dcaAmount: string; dcaMax: string;
  rebuyEnabled: boolean; rebuyDip: string; rebuyPercent: string; rebuyMax: string; rebuyCooldown: string;
  maxTradeSize: string; maxPositions: string; maxDailyTrades: string;
  multiToken: boolean; tokenCount: string; emergencyExitEnabled: boolean;
}) {
  const ir: Record<string, any> = {
    name: `AI Coach Strategy - ${answers.token || 'Custom'}`,
    chain: answers.chain,
    version: 2,
    groups: [{ id: 'g1', logic: 'ALL', conditions: [] as any[] }],
    actions: [] as any[],
    position_management: {} as Record<string, any>,
    risk_guard: {} as Record<string, any>,
  }

  // Advanced buy triggers take priority over basic
  if (answers.buyTriggers.length > 0) {
    ir.groups[0].logic = answers.triggerLogic === 'OR' ? 'ANY' : 'ALL'
    for (const sig of answers.buyTriggers) {
      const cond: Record<string, any> = { signal: sig }
      if (sig === 'rsi') cond.value = answers.rsiThreshold || '30'
      if (sig === 'ema_cross') { cond.fast = answers.emaFast || '9'; cond.slow = answers.emaSlow || '21' }
      if (sig === 'volume_spike') cond.multiple = answers.volumeMultiple || '3'
      if (sig === 'smart_money_buy') cond.count = '>=2'
      if (sig === 'whale_buy') cond.minUsd = '50000'
      ir.groups[0].conditions.push(cond)
    }
  } else {
    // Basic buy trigger
    if (answers.buyTrigger === 'smart_money') ir.groups[0].conditions.push({ signal: 'smart_money_buy', count: '>=2' })
    else if (answers.buyTrigger === 'price_dip') ir.groups[0].conditions.push({ signal: 'price_drop', percent: '5' })
    else if (answers.buyTrigger === 'volume_spike') ir.groups[0].conditions.push({ signal: 'volume_spike', multiple: '3' })
    else if (answers.buyTrigger === 'ai_decides') {
      ir.groups[0].conditions.push({ signal: 'smart_money_buy', count: '>=1' })
      ir.groups[0].conditions.push({ signal: 'volume_spike', multiple: '2' })
      ir.groups[0].logic = 'ANY'
    }
  }

  // Buy amount + advanced buy type
  let buyAmt = '500'
  if (answers.buyAmount === '100') buyAmt = '100'
  else if (answers.buyAmount === '500') buyAmt = '500'
  else if (answers.buyAmount === '1000') buyAmt = '1000'
  else if (answers.buyAmount === 'match_whale') buyAmt = 'match'
  else if (answers.buyAmount === 'half_whale') buyAmt = 'match_50'

  if (answers.buyType === 'limit' && answers.limitPrice) {
    ir.actions.push({ type: 'limit_buy', amount: buyAmt, limitPrice: answers.limitPrice })
  } else if (answers.buyType === 'scale_in') {
    ir.actions.push({ type: 'scale_in', amount: buyAmt, intervals: Number(answers.scaleIntervals) || 4, scalePercent: Number(answers.scalePercent) || 25 })
  } else {
    ir.actions.push({ type: 'market_buy', amount: buyAmt })
  }

  if (answers.maxTradeSize) ir.risk_guard.maxTradeSize = Number(answers.maxTradeSize)

  // Sell strategy — advanced ladder takes priority
  const hasAdvancedLadder = answers.sellLadder.some(l => l.target && l.sell)
  if (hasAdvancedLadder) {
    ir.position_management.profitTargets = answers.sellLadder
      .filter(l => l.target && l.sell)
      .map(l => ({ target: Number(l.target), sellPercent: Number(l.sell) }))
    if (answers.trailingStopPct) ir.position_management.trailingStop = { percent: Number(answers.trailingStopPct) }
  } else {
    if (answers.sellStrategy === 'quick_10') ir.position_management.profitTargets = [{ target: 10, sellPercent: 100 }]
    else if (answers.sellStrategy === 'moderate_25') ir.position_management.profitTargets = [{ target: 25, sellPercent: 100 }]
    else if (answers.sellStrategy === 'moon_bag') ir.position_management.profitTargets = [{ target: 50, sellPercent: 50 }, { target: 100, sellPercent: 100 }]
    else if (answers.sellStrategy === 'ladder') ir.position_management.profitTargets = [{ target: 25, sellPercent: 25 }, { target: 50, sellPercent: 25 }, { target: 100, sellPercent: 50 }]
    else if (answers.sellStrategy === 'trailing') ir.position_management.trailingStop = { percent: 5 }
  }

  // Advanced position sizing
  if (answers.stopLossPct) ir.risk_guard.stopLoss = Number(answers.stopLossPct)
  if (answers.maxPositions) ir.risk_guard.maxPositions = Number(answers.maxPositions)
  if (answers.maxDailyTrades) ir.risk_guard.maxDailyTrades = Number(answers.maxDailyTrades)

  // Risk — basic
  if (!answers.stopLossPct || answers.stopLossPct === '15') {
    if (answers.riskStrategy === 'stop_10') ir.risk_guard.stopLoss = 10
    else if (answers.riskStrategy === 'stop_15') ir.risk_guard.stopLoss = 15
    else if (answers.riskStrategy === 'dca_down') {
      ir.risk_guard.stopLoss = ir.risk_guard.stopLoss || 20
      if (!answers.dcaEnabled) ir.position_management.dca = { triggerPercent: 10, amountPercent: 20, maxCount: 3 }
    } else if (answers.riskStrategy === 'rug_exit') {
      ir.risk_guard.stopLoss = ir.risk_guard.stopLoss || 15
      if (!answers.emergencyExitEnabled) ir.risk_guard.emergencyExit = { triggers: ['developer_selling', 'liquidity_removed', 'rug_probability'] }
    } else if (answers.riskStrategy === 'all') {
      ir.risk_guard.stopLoss = ir.risk_guard.stopLoss || 15
      if (!answers.dcaEnabled) ir.position_management.dca = { triggerPercent: 10, amountPercent: 20, maxCount: 3 }
      if (!answers.emergencyExitEnabled) ir.risk_guard.emergencyExit = { triggers: ['developer_selling', 'liquidity_removed'] }
    }
  }

  // Advanced DCA
  if (answers.dcaEnabled) {
    ir.position_management.dca = {
      triggerPercent: Number(answers.dcaTrigger) || 10,
      amountPercent: Number(answers.dcaAmount) || 20,
      maxCount: Number(answers.dcaMax) || 3,
    }
  }

  // Advanced rebuy
  if (answers.rebuyEnabled) {
    ir.position_management.rebuyDip = {
      dipPercent: Number(answers.rebuyDip) || 20,
      rebuyPercent: Number(answers.rebuyPercent) || 25,
      maxRebuys: Number(answers.rebuyMax) || 3,
      cooldownMinutes: Number(answers.rebuyCooldown) || 30,
    }
  }

  // Advanced emergency exit
  if (answers.emergencyExitEnabled) {
    ir.risk_guard.emergencyExit = { triggers: ['developer_selling', 'liquidity_removed', 'rug_probability'] }
  }

  // Loop
  if (answers.loopEnabled) {
    ir.loop = { enabled: true, maxCount: Number(answers.maxLoops) || 10 }
    ir.risk_guard.maxDailyLoss = Number(answers.maxDailyLoss) || 500
  }

  // Multi-token
  if (answers.multiToken) {
    ir.multiToken = { enabled: true, tokenCount: Number(answers.tokenCount) || 1 }
  }

  return ir
}

/* ------------------------------------------------------------------ */
/*  Token quick-picks per chain                                        */
/* ------------------------------------------------------------------ */

const chainTokenPicks: Record<string, string[]> = {
  ethereum: ['PEPE', 'SHIB', 'DOGE', 'ETH', 'FLOKI'],
  solana: ['SOL', 'BONK', 'WIF', 'JUP', 'RNDR'],
  base: ['BRETT', 'DEGEN', 'TOSHI', 'ETH'],
  bsc: ['CAKE', 'BNB', 'BABYDOGE', 'FLOKI'],
}

const chainOptions = ['ethereum', 'solana', 'base', 'bsc'] as const

const COACH_TOTAL_STEPS = 7

function useScrollAnimation() {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true) },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, visible }
}

type BuilderMode = 'quick' | 'coach-basic' | 'coach-advanced' | 'advanced'

function BuilderLandingPage({ onSelectMode }: { onSelectMode: (mode: BuilderMode) => void }) {
  const builderCardsRef = useRef<HTMLDivElement>(null)
  const section2Anim = useScrollAnimation()
  const section3Anim = useScrollAnimation()
  const section4Anim = useScrollAnimation()
  const section5Anim = useScrollAnimation()
  const section6Anim = useScrollAnimation()

  const scrollToBuilders = () => {
    builderCardsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const sectionFade = (anim: { ref: React.RefObject<HTMLDivElement | null>; visible: boolean }) => ({
    ref: anim.ref,
    style: {
      opacity: anim.visible ? 1 : 0,
      transform: anim.visible ? 'translateY(0)' : 'translateY(30px)',
      transition: 'opacity 0.6s ease, transform 0.6s ease',
    } as CSSProperties,
  })

  return (
    <div style={{ width: '100%' }}>
      {/* Injected CSS animations */}
      <style>{`
        .strategy-landing-fullscreen aside,
        .strategy-landing-fullscreen nav,
        .strategy-landing-fullscreen [class*="sidebar"],
        .strategy-landing-fullscreen [class*="Sidebar"] {
          display: none !important;
        }
        .strategy-landing-fullscreen main {
          margin-left: 0 !important;
        }
        .strategy-landing-fullscreen [class*="TopBar"],
        .strategy-landing-fullscreen [class*="topbar"] {
          display: none !important;
        }
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .landing-builder-card {
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .landing-builder-card:hover {
          transform: translateY(-4px);
        }
        .landing-feature-card {
          transition: transform 0.25s ease, border-color 0.25s ease;
        }
        .landing-feature-card:hover {
          transform: translateY(-4px);
          border-color: #ffffff20 !important;
        }
        .landing-hero-btn {
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .landing-hero-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 30px rgba(255,255,255,0.15);
        }
        .landing-ghost-btn {
          transition: border-color 0.2s ease, color 0.2s ease;
        }
        .landing-ghost-btn:hover {
          border-color: #888888 !important;
          color: #e2e8f0 !important;
        }
      `}</style>

      {/* ---- SECTION 1: HERO ---- */}
      <div style={{
        background: 'linear-gradient(135deg, #000, #0a0a0a, #050505, #000)',
        backgroundSize: '400% 400%',
        animation: 'gradientShift 15s ease infinite',
        padding: '40px 20px 80px',
        textAlign: 'center',
        position: 'relative',
      }}>
        {/* Top nav bar */}
        <div style={{
          maxWidth: 1200, margin: '0 auto 60px', padding: '0 20px',
          textAlign: 'left',
        }}>
          <img src="/surge-logo.png" alt="Surge" style={{ height: 28, width: 'auto' }} />
        </div>

        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <h1 style={{
            fontSize: 48, fontWeight: 800, color: '#ffffff',
            marginBottom: 12, lineHeight: 1.1, letterSpacing: '-0.02em',
          }}>AI Strategy Builder</h1>
          <p style={{
            fontSize: 20, color: '#e2e8f0', fontWeight: 600,
            marginBottom: 20, letterSpacing: '0.02em',
          }}>AI trading made easy</p>
          <p style={{
            fontSize: 16, color: '#b0b0b0', lineHeight: 1.6,
            maxWidth: 560, margin: '0 auto 40px',
          }}>
            Build, deploy, and manage automated trading strategies
            with AI that adapts to market conditions.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginBottom: 60 }}>
            <button
              className="landing-hero-btn"
              onClick={scrollToBuilders}
              style={{
                padding: '14px 36px', borderRadius: 10,
                background: '#ffffff', border: 'none', color: '#000000',
                fontSize: 15, fontWeight: 700, cursor: 'pointer',
              }}
            >Start Building</button>
            <button
              className="landing-ghost-btn"
              onClick={() => {}}
              style={{
                padding: '14px 36px', borderRadius: 10,
                background: 'transparent', border: '1px solid #333333',
                color: '#e2e8f0', fontSize: 15, fontWeight: 600, cursor: 'pointer',
              }}
            >Watch Demo</button>
          </div>

          {/* Stats Bar */}
          <div style={{
            display: 'flex', justifyContent: 'center', gap: 0,
            flexWrap: 'wrap',
            borderTop: '1px solid #1a1a1a', paddingTop: 32,
          }}>
            {[
              { value: '50+', label: 'Trading Signals' },
              { value: '4', label: 'Supported Chains' },
              { value: '100%', label: 'Non-Custodial' },
              { value: '0.5%', label: 'Per Trade' },
            ].map((stat, i) => (
              <div key={i} style={{
                flex: '1 1 140px', textAlign: 'center',
                padding: '0 20px',
                borderRight: i < 3 ? '1px solid #1a1a1a' : 'none',
              }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#ffffff', marginBottom: 4 }}>{stat.value}</div>
                <div style={{ fontSize: 12, color: '#888888', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---- SECTION 2: HOW IT WORKS ---- */}
      <div {...sectionFade(section2Anim)} style={{
        ...sectionFade(section2Anim).style,
        maxWidth: 1200, margin: '0 auto', padding: '100px 20px',
      }}>
        <h2 style={{
          fontSize: 36, fontWeight: 800, color: '#ffffff',
          textAlign: 'center', marginBottom: 60, letterSpacing: '-0.01em',
        }}>How It Works</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
          {[
            {
              step: '1',
              title: 'Choose Your Style',
              desc: 'Pick from Quick Start presets, guided AI Coach, or advanced canvas builder.',
            },
            {
              step: '2',
              title: 'AI Builds Your Strategy',
              desc: 'Answer simple questions. AI analyzes the token, suggests entry/exit, and runs a backtest preview.',
            },
            {
              step: '3',
              title: 'Deploy & Earn',
              desc: 'One click deploy. Your bot trades 24/7 while you sleep. Track P&L in real-time.',
            },
          ].map((item, i) => (
            <div key={i} style={{
              background: '#0a0a0a', border: '1px solid #1a1a1a',
              borderRadius: 16, padding: 32, position: 'relative',
              animation: section2Anim.visible ? `fadeInUp 0.6s ease ${i * 0.15}s both` : 'none',
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: '#ffffff', color: '#000000',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, fontWeight: 800, marginBottom: 20,
              }}>{item.step}</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>{item.title}</div>
              <div style={{ fontSize: 15, color: '#888888', lineHeight: 1.6 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ---- SECTION 3: CHOOSE YOUR BUILDER ---- */}
      <div ref={builderCardsRef}>
        <div {...sectionFade(section3Anim)} style={{
          ...sectionFade(section3Anim).style,
          maxWidth: 1200, margin: '0 auto', padding: '80px 20px 100px',
        }}>
          <h2 style={{
            fontSize: 36, fontWeight: 800, color: '#ffffff',
            textAlign: 'center', marginBottom: 16, letterSpacing: '-0.01em',
          }}>Choose Your Builder</h2>
          <p style={{
            fontSize: 16, color: '#888888', textAlign: 'center', marginBottom: 60,
          }}>From one-click presets to full visual canvas</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
            {/* Quick Start */}
            <button
              className="landing-builder-card"
              onClick={() => onSelectMode('quick')}
              style={{
                padding: 32, borderRadius: 16, border: '1px solid #1a1a1a', background: '#0a0a0a',
                cursor: 'pointer', textAlign: 'left',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#ffffff30'; e.currentTarget.style.boxShadow = '0 0 20px rgba(255,255,255,0.05)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#1a1a1a'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 6, background: '#ffffff15', color: '#e2e8f0', letterSpacing: '0.05em' }}>BEGINNER</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>Quick Start</div>
              <div style={{ fontSize: 14, color: '#888888', marginBottom: 16, lineHeight: 1.6 }}>Pick a preset bot -- Scalp, DCA, Copy Wallet, Moon Bag, or Safety. Set 3-4 params and deploy.</div>
              <div style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>2 minutes -- no experience needed</div>
            </button>

            {/* AI Coach Basic -- RECOMMENDED */}
            <button
              className="landing-builder-card"
              onClick={() => onSelectMode('coach-basic')}
              style={{
                padding: 32, borderRadius: 16,
                border: '1px solid #333333',
                background: 'linear-gradient(135deg, #0a0a0a, #1a1a1a)',
                cursor: 'pointer', textAlign: 'left',
                boxShadow: '0 0 30px rgba(255,255,255,0.04)',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#ffffff'; e.currentTarget.style.boxShadow = '0 0 40px rgba(255,255,255,0.1)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#333333'; e.currentTarget.style.boxShadow = '0 0 30px rgba(255,255,255,0.04)' }}
            >
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 6, background: '#ffffff20', color: '#ffffff', letterSpacing: '0.05em' }}>RECOMMENDED</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>AI Coach -- Basic</div>
              <div style={{ fontSize: 14, color: '#888888', marginBottom: 16, lineHeight: 1.6 }}>Answer 6 simple questions. AI builds your strategy, runs a backtest preview, and deploys.</div>
              <div style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>5 minutes -- AI does the work</div>
            </button>

            {/* AI Coach Advanced */}
            <button
              className="landing-builder-card"
              onClick={() => onSelectMode('coach-advanced')}
              style={{
                padding: 32, borderRadius: 16,
                border: '1px solid #1a1a1a',
                background: '#0a0a0a',
                cursor: 'pointer', textAlign: 'left',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#ffffff30'; e.currentTarget.style.boxShadow = '0 0 20px rgba(255,255,255,0.05)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#1a1a1a'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 6, background: '#ffffff15', color: '#e2e8f0', letterSpacing: '0.05em' }}>INTERMEDIATE</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>AI Coach -- Advanced</div>
              <div style={{ fontSize: 14, color: '#888888', marginBottom: 16, lineHeight: 1.6 }}>Deeper options. Configure exact thresholds, multiple triggers, DCA levels, trailing stops, and custom exit rules.</div>
              <div style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>10 minutes -- full customization</div>
            </button>

            {/* Canvas Builder */}
            <button
              className="landing-builder-card"
              onClick={() => onSelectMode('advanced')}
              style={{
                padding: 32, borderRadius: 16, border: '1px solid #1a1a1a', background: '#0a0a0a',
                cursor: 'pointer', textAlign: 'left',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#88888840'; e.currentTarget.style.boxShadow = '0 0 20px rgba(136,136,136,0.05)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#1a1a1a'; e.currentTarget.style.boxShadow = 'none' }}
            >
              <div style={{ marginBottom: 16 }}>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 6, background: '#88888815', color: '#888888', letterSpacing: '0.05em' }}>EXPERT</span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>Canvas Builder</div>
              <div style={{ fontSize: 14, color: '#888888', marginBottom: 16, lineHeight: 1.6 }}>Full visual node canvas with 50+ blocks. Drag, connect, code view, custom logic. No hand-holding.</div>
              <div style={{ fontSize: 12, color: '#888888', fontWeight: 600 }}>Unlimited -- full control</div>
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <a href="/scalp-builder" style={{ fontSize: 13, color: '#888888', textDecoration: 'none' }}>
              Looking for multi-token scalping? <span style={{ color: '#00d4aa' }}>&rarr; Scalp Builder</span>
            </a>
          </div>
        </div>
      </div>

      {/* ---- SECTION 4: FEATURES GRID ---- */}
      <div {...sectionFade(section4Anim)} style={{
        ...sectionFade(section4Anim).style,
        maxWidth: 1200, margin: '0 auto', padding: '80px 20px 100px',
      }}>
        <h2 style={{
          fontSize: 36, fontWeight: 800, color: '#ffffff',
          textAlign: 'center', marginBottom: 60, letterSpacing: '-0.01em',
        }}>Built for Traders</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {[
            {
              title: 'Non-Custodial',
              desc: 'Your keys, your funds. We never touch your private keys. Every trade requires your wallet signature.',
            },
            {
              title: 'Multi-Chain',
              desc: 'Ethereum, Solana, Base, BSC. One strategy builder, any chain. Expand to new networks as they launch.',
            },
            {
              title: 'Smart Signals',
              desc: '50+ on-chain signals from smart money tracking to technical indicators. Mix and match for your edge.',
            },
            {
              title: 'AI-Powered',
              desc: 'Token analysis, backtest before deploy, smart recommendations. AI adapts your strategy to market shifts.',
            },
            {
              title: 'Risk Management',
              desc: 'Stop loss, trailing stop, emergency exit on rug detect. Protect your capital automatically.',
            },
            {
              title: 'Loop & DCA',
              desc: 'Auto-rebuy on dips, profit ladder, scale in/out. Compound gains while managing drawdown.',
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="landing-feature-card"
              style={{
                background: '#0a0a0a', border: '1px solid #1a1a1a',
                borderRadius: 16, padding: 32,
                animation: section4Anim.visible ? `fadeInUp 0.6s ease ${i * 0.1}s both` : 'none',
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0', marginBottom: 10 }}>{feature.title}</div>
              <div style={{ fontSize: 14, color: '#888888', lineHeight: 1.7 }}>{feature.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ---- SECTION 5: SECURITY ---- */}
      <div {...sectionFade(section5Anim)} style={{
        ...sectionFade(section5Anim).style,
        maxWidth: 1200, margin: '0 auto', padding: '80px 20px 100px',
      }}>
        <h2 style={{
          fontSize: 36, fontWeight: 800, color: '#ffffff',
          textAlign: 'center', marginBottom: 12, letterSpacing: '-0.01em',
        }}>Your Assets, Your Control</h2>
        <p style={{
          fontSize: 16, color: '#888888', textAlign: 'center', marginBottom: 60,
          maxWidth: 520, margin: '0 auto 60px', lineHeight: 1.6,
        }}>
          Non-custodial execution. Your keys never leave your wallet.
          Every trade requires your signature.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {[
            {
              title: 'Identity Isolation',
              desc: 'Every interaction verified on-chain. No centralized account system. Your wallet is your identity.',
            },
            {
              title: 'Memory Isolation',
              desc: 'Trading history and strategy data stays private. No cross-user data leakage. Your edge stays yours.',
            },
            {
              title: 'Permission Isolation',
              desc: 'Trades require your wallet signature. No blanket approvals. Revoke access anytime.',
            },
          ].map((item, i) => (
            <div key={i} style={{
              background: '#0a0a0a', border: '1px solid #1a1a1a',
              borderRadius: 16, padding: 32,
              animation: section5Anim.visible ? `fadeInUp 0.6s ease ${i * 0.15}s both` : 'none',
            }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0', marginBottom: 10 }}>{item.title}</div>
              <div style={{ fontSize: 14, color: '#888888', lineHeight: 1.7 }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ---- SECTION 6: CTA ---- */}
      <div {...sectionFade(section6Anim)} style={{
        ...sectionFade(section6Anim).style,
        textAlign: 'center', padding: '80px 20px 120px',
      }}>
        <h2 style={{
          fontSize: 36, fontWeight: 800, color: '#ffffff',
          marginBottom: 32, letterSpacing: '-0.01em',
        }}>Ready to build your first bot?</h2>
        <button
          className="landing-hero-btn"
          onClick={() => onSelectMode('coach-basic')}
          style={{
            padding: '16px 44px', borderRadius: 12,
            background: '#ffffff', border: 'none', color: '#000000',
            fontSize: 16, fontWeight: 700, cursor: 'pointer',
          }}
        >Start Building -- Free</button>
      </div>

      {/* Section 7: Built by SurgeChain */}
      <div style={{ padding: '60px 20px 80px', borderTop: '1px solid #1a1a1a' }}>
        <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
            <img src="/surge-logo.png" alt="SurgeChain" style={{ height: 32, width: 'auto' }} />
          </div>
          <p style={{ fontSize: 14, color: '#888888', lineHeight: 1.7, marginBottom: 20 }}>
            Built on <strong style={{ color: '#e2e8f0' }}>SurgeChain</strong> — a dual-execution blockchain for high-performance financial markets. Deterministic trading, verifiable infrastructure, non-custodial by design.
          </p>
          <a
            href="https://surgechain.io"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '10px 24px', borderRadius: 8,
              border: '1px solid #1a1a1a', background: 'transparent',
              color: '#e2e8f0', fontSize: 13, fontWeight: 600,
              textDecoration: 'none', cursor: 'pointer',
              transition: 'border-color 0.2s, color 0.2s',
            }}
            onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => { e.currentTarget.style.borderColor = '#ffffff'; e.currentTarget.style.color = '#ffffff' }}
            onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => { e.currentTarget.style.borderColor = '#1a1a1a'; e.currentTarget.style.color = '#e2e8f0' }}
          >
            Learn more about SurgeChain
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 2h7v7M12 2L2 12"/></svg>
          </a>
        </div>
      </div>
    </div>
  )
}

function StrategiesInner() {
  const [builderMode, setBuilderMode] = useState<'select' | 'quick' | 'coach' | 'advanced'>(() => {
    const saved = sessionStorage.getItem('surge_builder_mode')
    if (saved === 'quick' || saved === 'coach' || saved === 'advanced') return saved
    return 'select'
  })

  useEffect(() => {
    sessionStorage.setItem('surge_builder_mode', builderMode)
  }, [builderMode])

  // Hide sidebar/topbar when on landing page
  useEffect(() => {
    if (builderMode === 'select') {
      document.body.classList.add('strategy-landing-fullscreen')
    } else {
      document.body.classList.remove('strategy-landing-fullscreen')
    }
    return () => document.body.classList.remove('strategy-landing-fullscreen')
  }, [builderMode])

  // Quick Start state
  const [quickBot, setQuickBot] = useState<string | null>(null)
  const [quickConfig, setQuickConfig] = useState({
    token: '',
    chain: 'ethereum',
    buyAmount: '500',
    takeProfit: '25',
    stopLoss: '15',
    dcaDips: '3',
    dcaAmount: '200',
    dcaTrigger: '10',
    walletAddress: '',
    matchPercent: '50',
    ladderLevels: [{ target: '25', sell: '25' }, { target: '50', sell: '25' }, { target: '100', sell: '50' }],
  })

  // AI Coach state
  const [coachLevel, setCoachLevel] = useState<'basic' | 'advanced'>('basic')
  const [coachStep, setCoachStep] = useState(1)
  const [coachAnswers, setCoachAnswers] = useState({
    token: '',
    chain: 'ethereum',
    buyTrigger: '',
    buyAmount: '',
    sellStrategy: '',
    sellAmount: '',
    riskStrategy: '',
    loopEnabled: false,
    maxLoops: '10',
    maxDailyLoss: '500',
    // Advanced coach fields
    buyTriggers: [] as string[],    // multiple triggers
    triggerLogic: 'AND' as 'AND' | 'OR',
    rsiThreshold: '30',
    emaFast: '9',
    emaSlow: '21',
    volumeMultiple: '3',
    buyType: 'market',              // market | limit | scale_in
    limitPrice: '',
    scaleIntervals: '4',
    scalePercent: '25',
    sellLadder: [{ target: '25', sell: '25' }, { target: '50', sell: '25' }, { target: '100', sell: '50' }],
    trailingStopPct: '5',
    stopLossPct: '15',
    dcaEnabled: false,
    dcaTrigger: '10',
    dcaAmount: '20',
    dcaMax: '3',
    rebuyEnabled: false,
    rebuyDip: '20',
    rebuyPercent: '25',
    rebuyMax: '3',
    rebuyCooldown: '30',
    maxTradeSize: '1000',
    maxPositions: '3',
    maxDailyTrades: '10',
    multiToken: false,
    tokenCount: '1',
    emergencyExitEnabled: true,
    maxTradesPerTokenPerDay: '',
    cooldownBetweenTrades: '',
    strategyListId: null as number | null,
    strategyListName: '',
    strategyListTokenCount: 0,
  })

  // Token list integration — read from localStorage on mount
  useEffect(() => {
    const raw = localStorage.getItem('dexstreet_strategy_list')
    if (raw) {
      try {
        const data = JSON.parse(raw)
        if (data && data.id) {
          setCoachAnswers(p => ({
            ...p,
            strategyListId: data.id,
            strategyListName: data.name || '',
            strategyListTokenCount: data.tokenCount || 0,
            multiToken: true,
            tokenCount: String(data.tokenCount || 1),
          }))
          setPromptConfig(p => ({ ...p, mode: 'list', listId: data.id, listName: data.name || '', listCount: data.tokenCount || 0 }))
        }
      } catch { /* ignore */ }
    }
  }, [])

  // Fetch saved token lists for advanced builder palette + prompt config
  useEffect(() => {
    if (builderMode === 'advanced') {
      const token = localStorage.getItem('dexstreet_token')
      if (token) {
        import('../api/tokenLists').then(mod => {
          mod.getTokenLists().then((res: any) => {
            const lists = Array.isArray(res) ? res : (res as any)?.lists || []
            setSavedTokenLists(lists)
          }).catch(() => {})
        })
      }
    }
  }, [builderMode])

  // Backtest preview state (coach review step)
  const [coachBacktest, setCoachBacktest] = useState<{ roi: string; winRate: string; trades: string; maxDrawdown: string; chartData: number[] } | null>(null)
  const [coachBacktestLoading, setCoachBacktestLoading] = useState(false)

  // AI token analysis state
  const [tokenAnalysis, setTokenAnalysis] = useState<{ recommendation: string; volatility: string; trend: string; presets: Partial<typeof coachAnswers> } | null>(null)
  const [analyzingToken, setAnalyzingToken] = useState(false)

  const [selectedChain, setSelectedChain] = useState('ethereum')
  const [nodes, setNodes] = useState<Node[]>(defaultNodes)
  const [edges, setEdges] = useState<Edge[]>(defaultEdges)
  const [activeStep, setActiveStep] = useState(1)
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({})
  const [strategyName, setStrategyName] = useState('Smart Money Hunter')
  const [strategyDesc, setStrategyDesc] = useState('When 3+ smart money wallets buy a token and wallet score is above 80 with low risk, execute a buy up to $500.')
  const [showCodeView, setShowCodeView] = useState(false)
  const [showJSONPanel, setShowJSONPanel] = useState(false)
  const [codeText, setCodeText] = useState(() => nodesToCode(defaultNodes, defaultEdges))
  const [promptText, setPromptText] = useState('')
  const [promptLoading, setPromptLoading] = useState(false)
  const [promptConfigOpen, setPromptConfigOpen] = useState(false)
  const [promptConfig, setPromptConfig] = useState({
    mode: 'single' as 'single' | 'multi' | 'list',
    token: '',
    chain: 'ethereum',
    amount: '500',
    tokens: [''] as string[],
    listId: null as number | null,
    listName: '',
    listCount: 0,
  })
  const [paperTrade, setPaperTrade] = useState(true)

  // Token list import state (advanced builder)
  const [importListOpen, setImportListOpen] = useState(false)
  const [savedTokenLists, setSavedTokenLists] = useState<any[]>([])
  const [loadedList, setLoadedList] = useState<{ id: number; name: string; count: number } | null>(null)

  // Risk limits
  const [maxTradeSize, setMaxTradeSize] = useState('500')
  const [dailyCap, setDailyCap] = useState('2000')
  const [stopLoss, setStopLoss] = useState('25')
  const [slippage, setSlippage] = useState('3')

  const [deployModalOpen, setDeployModalOpen] = useState(false)
  const [toolbarTab, setToolbarTab] = useState<string>('triggers')
  const [deployedStrategy, setDeployedStrategy] = useState<{ name: string; chain: string; summary: string; id?: string } | null>(null)
  const [showAnnotations, setShowAnnotations] = useState(false)

  const [saving, setSaving] = useState(false)
  const [backtesting, setBacktesting] = useState(false)
  const [backtestResults, setBacktestResults] = useState<{ roi: string; winRate: string; trades: string; maxDrawdown: string } | null>(null)
  const [currentStrategyId, setCurrentStrategyId] = useState<string | null>(null)
  const [savedStrategies, setSavedStrategies] = useState<any[]>([])
  const [loadMenuOpen, setLoadMenuOpen] = useState(false)
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [clearConfirm, setClearConfirm] = useState(false)
  const [cameFromCoachOrDeploy, setCameFromCoachOrDeploy] = useState(false)
  const [coachPanelOpen, setCoachPanelOpen] = useState(true)

  // Settings panel state for click-to-add UX
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [justAddedNodeId, setJustAddedNodeId] = useState<string | null>(null)
  const [pulsingItemId, setPulsingItemId] = useState<string | null>(null)

  const reactFlowWrapper = useRef<HTMLDivElement>(null)
  const nodeIdCounter = useRef(10)

  const reactFlowInstance = useReactFlow()

  const nodeTypes: NodeTypes = useMemo(() => ({
    conditionNode: ConditionNode,
    operatorNode: OperatorNode,
    actionNode: ActionNode,
    monitorNode: MonitorNode,
    loopBackNode: LoopBackNode,
    stopNode: StopNode,
    takeProfitNode: TakeProfitNode,
    stopLossNode: StopLossNode,
    dcaNode: DCANode,
    rebuyDipNode: RebuyDipNode,
    profitLadderNode: ProfitLadderNode,
    riskControlNode: RiskControlNode,
    multiTokenNode: MultiTokenNode,
    waitNode: WaitNode,
    notNode: NotNode,
    ifElseNode: IfElseNode,
  }), [])

  const activeSignalCategories = useMemo(() => {
    return selectedChain === 'solana' ? solanaSignalCategories : evmSignalCategories
  }, [selectedChain])

  const toolbarCategories = useMemo(() => [
    { id: 'triggers', label: 'Triggers', color: GREEN,
      items: selectedChain === 'solana'
        ? [...solanaSignals, ...marketSignals, ...trendSignals]
        : [...walletSignals, ...marketSignals, ...trendSignals] },
    { id: 'buy', label: 'Buy', color: BLUE, items: buyActions },
    { id: 'sell', label: 'Sell', color: RED, items: sellActions },
    { id: 'risk', label: 'Risk', color: ORANGE, items: [...riskSignals, ...riskActions] },
    { id: 'position', label: 'Position', color: GOLD, items: positionActions },
    { id: 'logic', label: 'Logic', color: PURPLE, items: logicSignals },
    { id: 'control', label: 'Control', color: '#888888', items: managementActions },
  ], [selectedChain])

  // Generate JSON from current graph state
  const strategyJSON = useMemo(() => {
    return generateStrategyJSON(nodes, edges, selectedChain)
  }, [nodes, edges, selectedChain])

  const strategyJSONStr = useMemo(() => {
    return JSON.stringify(strategyJSON, null, 2)
  }, [strategyJSON])

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  )
  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [],
  )
  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => {
        const sourceNode = nodes.find(n => n.id === connection.source)
        const isLoopBack = sourceNode?.type === 'loopBackNode'
        const color = isLoopBack ? GOLD : getEdgeColorForSourceNode(sourceNode)
        const edgeStyle = isLoopBack
          ? { stroke: GOLD, strokeDasharray: '5 5', strokeWidth: 2 }
          : { stroke: color, strokeWidth: 1.5 }

        return addEdge({
          ...connection,
          type: 'smoothstep',
          animated: isLoopBack,
          style: edgeStyle,
          markerEnd: { type: MarkerType.ArrowClosed, color },
        }, eds)
      })
    },
    [nodes],
  )

  const handleDetailChange = useCallback((nodeId: string, detail: string) => {
    setNodes(nds => nds.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, detail } } : n
    ))
  }, [])

  const handleLabelChange = useCallback((nodeId: string, label: string) => {
    setNodes(nds => nds.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, label } } : n
    ))
  }, [])

  const handleSellChange = useCallback((nodeId: string, pct: number, amt: string) => {
    setNodes(nds => nds.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, sellPercent: pct, customAmount: amt, detail: amt ? `$${amt}` : `${pct}%` } } : n
    ))
  }, [])

  const handleParamChange = useCallback((nodeId: string, key: string, value: string) => {
    setNodes(nds => nds.map(n =>
      n.id === nodeId ? { ...n, data: { ...n.data, [key]: value } } : n
    ))
  }, [])

  // Click-to-add handler: primary interaction model
  const handleClickToAdd = useCallback((signalDef: SignalDef) => {
    // Block duplicate CONDITION signals (allow duplicates for operators, actions, control nodes)
    const isConditionSignal = !signalDef.nodeType || signalDef.nodeType === 'condition'
    if (isConditionSignal) {
      const existing = nodes.find(n => n.data?.signalId === signalDef.id)
      if (existing) {
        setSelectedNodeId(existing.id)
        setSettingsOpen(true)
        showToast({ type: 'info', message: `${signalDef.name} already on board — editing it` })
        return
      }
    }

    const newId = `click_${nodeIdCounter.current++}`
    const paramStr = Object.entries(signalDef.params).map(([k, v]) => `${k}: ${v}`).join(', ')

    let rfNodeType = 'conditionNode'
    const labelText = signalDef.name
    const detailText = paramStr
    const extraData: Record<string, unknown> = { signalId: signalDef.id }

    if (signalDef.nodeType === 'monitor') {
      rfNodeType = 'monitorNode'
      extraData.detail = 'Watching P&L'
    } else if (signalDef.nodeType === 'loop') {
      rfNodeType = 'loopBackNode'
    } else if (signalDef.nodeType === 'stop') {
      rfNodeType = 'stopNode'
    } else if (signalDef.nodeType === 'takeProfit') {
      rfNodeType = 'takeProfitNode'
      extraData.percent = signalDef.params.percent || '20'
      extraData.detail = `+${signalDef.params.percent || '20'}%`
    } else if (signalDef.nodeType === 'stopLoss') {
      rfNodeType = 'stopLossNode'
      extraData.percent = signalDef.params.percent || '10'
      extraData.detail = `-${signalDef.params.percent || '10'}%`
    } else if (signalDef.nodeType === 'action') {
      rfNodeType = 'actionNode'
      extraData.actionType = signalDef.actionCategory === 'sell' ? 'sell' : 'buy'
      extraData.actionCategory = signalDef.actionCategory
      if (signalDef.params.sellPercent) extraData.sellPercent = Number(signalDef.params.sellPercent)
    } else if (signalDef.nodeType === 'dca') {
      rfNodeType = 'dcaNode'
      extraData.dcaTriggerDrop = signalDef.params.dcaTriggerDrop || '10'
      extraData.dcaPercent = signalDef.params.dcaPercent || '20'
      extraData.maxDcaCount = signalDef.params.maxDcaCount || '3'
    } else if (signalDef.nodeType === 'rebuyDip') {
      rfNodeType = 'rebuyDipNode'
      extraData.dipPercent = signalDef.params.dipPercent || '20'
      extraData.rebuyPercent = signalDef.params.rebuyPercent || '20'
      extraData.maxRebuys = signalDef.params.maxRebuys || '3'
      extraData.cooldownMinutes = signalDef.params.cooldownMinutes || '30'
    } else if (signalDef.nodeType === 'profitLadder') {
      rfNodeType = 'profitLadderNode'
      extraData.levels = [
        { target: '25', sell: '25' },
        { target: '50', sell: '25' },
        { target: '100', sell: '50' },
      ]
    } else if (signalDef.nodeType === 'riskControl') {
      rfNodeType = 'riskControlNode'
    } else if (signalDef.nodeType === 'multiToken') {
      rfNodeType = 'multiTokenNode'
      extraData.scope = 'Current Token'
    } else if (signalDef.nodeType === 'wait') {
      rfNodeType = 'waitNode'
      extraData.waitMinutes = signalDef.params.waitMinutes || '30'
    } else if (signalDef.nodeType === 'not') {
      rfNodeType = 'notNode'
    } else if (signalDef.nodeType === 'ifElse') {
      rfNodeType = 'ifElseNode'
    } else if (signalDef.nodeType === 'operator') {
      rfNodeType = 'operatorNode'
      extraData.label = signalDef.name
    }

    const category = getNodeCategory(signalDef.id, rfNodeType)

    const newNode: Node = {
      id: newId,
      type: rfNodeType,
      position: { x: 0, y: 0 },
      data: {
        label: rfNodeType === 'operatorNode' ? (extraData.label || labelText) : labelText,
        detail: extraData.detail ?? detailText,
        ...extraData,
        onDelete: () => {
          setNodes(prev => autoLayoutNodes(prev.filter(n => n.id !== newId)))
          setEdges(prev => prev.filter(e => e.source !== newId && e.target !== newId))
        },
        ...(rfNodeType === 'conditionNode' ? { onDetailChange: (detail: string) => handleDetailChange(newId, detail) } : {}),
        ...(rfNodeType === 'operatorNode' ? { onLabelChange: (label: string) => handleLabelChange(newId, label) } : {}),
        ...(rfNodeType === 'actionNode' ? { onSellChange: (pct: number, amt: string) => handleSellChange(newId, pct, amt) } : {}),
        ...(['dcaNode', 'rebuyDipNode', 'profitLadderNode', 'riskControlNode', 'multiTokenNode', 'waitNode'].includes(rfNodeType)
          ? { onParamChange: (key: string, value: string) => handleParamChange(newId, key, value) }
          : {}),
        ...(['takeProfitNode', 'stopLossNode'].includes(rfNodeType)
          ? { onDetailChange: (detail: string) => handleDetailChange(newId, detail) }
          : {}),
      },
      className: 'node-appear',
    }

    // Auto-create edges based on category
    const newEdges: Edge[] = []

    setNodes(prev => {
      const existingNodes = prev

      if (category === 'condition') {
        // Connect new condition to ALL existing operators
        const operators = existingNodes.filter(n => n.type === 'operatorNode')
        if (operators.length > 0) {
          const lastOp = operators[operators.length - 1]
          newEdges.push({
            id: `e-${newId}-${lastOp.id}`,
            source: newId,
            target: lastOp.id,
            type: 'smoothstep',
            animated: false,
            style: { stroke: getEdgeColorForSourceNode(newNode), strokeWidth: 1.5 },
            markerEnd: { type: MarkerType.ArrowClosed, color: getEdgeColorForSourceNode(newNode) },
          })
        } else {
          // No operator yet — if actions exist, connect directly (will be re-wired when AND/OR added)
          const firstAction = existingNodes.find(n =>
            n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode'
          )
          if (firstAction) {
            newEdges.push({
              id: `e-${newId}-${firstAction.id}`,
              source: newId,
              target: firstAction.id,
              type: 'smoothstep',
              animated: false,
              style: { stroke: getEdgeColorForSourceNode(newNode), strokeWidth: 1.5 },
              markerEnd: { type: MarkerType.ArrowClosed, color: getEdgeColorForSourceNode(newNode) },
            })
          }
        }
      } else if (category === 'operator') {
        // Connect ALL conditions (not just unconnected) to this operator
        const currentEdges = edges
        const allConditions = existingNodes.filter(n => n.type === 'conditionNode')
        allConditions.forEach(c => {
          // Remove any existing direct condition→action edges (will be re-routed through operator)
          const directToAction = currentEdges.filter(e =>
            e.source === c.id && existingNodes.find(t => t.id === e.target)?.type !== 'operatorNode'
          )
          if (directToAction.length > 0) {
            setEdges(prev => prev.filter(e => !directToAction.some(d => d.id === e.id)))
          }
          // Check if already connected to this operator
          const alreadyConnected = currentEdges.some(e => e.source === c.id && e.target === newId)
          if (!alreadyConnected) {
            newEdges.push({
              id: `e-${Date.now()}-${c.id}-${newId}`,
              source: c.id,
              target: newId,
              type: 'smoothstep',
              animated: false,
              style: { stroke: getEdgeColorForSourceNode(c), strokeWidth: 1.5 },
              markerEnd: { type: MarkerType.ArrowClosed, color: getEdgeColorForSourceNode(c) },
            })
          }
        })
        // Connect operator to first action (if exists)
        const firstAction = existingNodes.find(n =>
          n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode'
        )
        if (firstAction) {
          newEdges.push({
            id: `e-${Date.now()}-${newId}-act`,
            source: newId,
            target: firstAction.id,
            type: 'smoothstep',
            animated: false,
            style: { stroke: WHITE_EDGE, strokeWidth: 1.5 },
            markerEnd: { type: MarkerType.ArrowClosed, color: WHITE_EDGE },
          })
        }
      } else if (category === 'action') {
        // Check if this is the FIRST action or a subsequent one
        const existingActions = existingNodes.filter(n =>
          n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode'
        )
        if (existingActions.length > 0) {
          // Chain after last action (sequential: Buy → Sell → etc.)
          const lastAction = existingActions[existingActions.length - 1]
          newEdges.push({
            id: `e-${lastAction.id}-${newId}`,
            source: lastAction.id,
            target: newId,
            type: 'smoothstep',
            animated: false,
            style: { stroke: WHITE_EDGE, strokeWidth: 1.5 },
            markerEnd: { type: MarkerType.ArrowClosed, color: WHITE_EDGE },
          })
        } else {
          // First action — connect from operator (preferred) or all conditions
          const lastOp = [...existingNodes].reverse().find(n => n.type === 'operatorNode')
          if (lastOp) {
            newEdges.push({
              id: `e-${lastOp.id}-${newId}`,
              source: lastOp.id,
              target: newId,
              type: 'smoothstep',
              animated: false,
              style: { stroke: WHITE_EDGE, strokeWidth: 1.5 },
              markerEnd: { type: MarkerType.ArrowClosed, color: WHITE_EDGE },
            })
          } else {
            // No operator — connect ALL conditions directly to this action
            const allConditions = existingNodes.filter(n => n.type === 'conditionNode')
            allConditions.forEach(c => {
              newEdges.push({
                id: `e-${c.id}-${newId}`,
                source: c.id,
                target: newId,
                type: 'smoothstep',
                animated: false,
                style: { stroke: getEdgeColorForSourceNode(c), strokeWidth: 1.5 },
                markerEnd: { type: MarkerType.ArrowClosed, color: getEdgeColorForSourceNode(c) },
              })
            })
          }
        }
      } else if (category === 'position') {
        const lastAction = [...existingNodes].reverse().find(n =>
          n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode' || n.type === 'monitorNode'
        )
        if (lastAction) {
          newEdges.push({
            id: `e-${lastAction.id}-${newId}`,
            source: lastAction.id,
            target: newId,
            type: 'smoothstep',
            animated: false,
            style: { stroke: getEdgeColorForSourceNode(lastAction), strokeWidth: 1.5 },
            markerEnd: { type: MarkerType.ArrowClosed, color: getEdgeColorForSourceNode(lastAction) },
          })
        }
      } else if (category === 'control') {
        if (rfNodeType === 'loopBackNode') {
          const firstAction = existingNodes.find(n => n.type === 'actionNode')
          const lastAction = [...existingNodes].reverse().find(n =>
            n.type === 'actionNode' || n.type === 'takeProfitNode'
          )
          if (lastAction) {
            newEdges.push({
              id: `e-${lastAction.id}-${newId}`,
              source: lastAction.id,
              target: newId,
              type: 'smoothstep',
              animated: false,
              style: { stroke: GOLD, strokeWidth: 1.5 },
              markerEnd: { type: MarkerType.ArrowClosed, color: GOLD },
            })
          }
          if (firstAction) {
            newEdges.push({
              id: `e-${newId}-${firstAction.id}`,
              source: newId,
              target: firstAction.id,
              type: 'smoothstep',
              animated: true,
              style: { stroke: GOLD, strokeDasharray: '5 5', strokeWidth: 2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: GOLD },
            })
          }
        } else {
          const lastNode = existingNodes[existingNodes.length - 1]
          if (lastNode) {
            newEdges.push({
              id: `e-${lastNode.id}-${newId}`,
              source: lastNode.id,
              target: newId,
              type: 'smoothstep',
              animated: false,
              style: { stroke: WHITE_EDGE, strokeWidth: 1.5 },
              markerEnd: { type: MarkerType.ArrowClosed, color: WHITE_EDGE },
            })
          }
        }
      }

      return autoLayoutNodes([...prev, newNode])
    })

    setEdges(prev => [...prev, ...newEdges])

    // Open settings panel for the new node
    setSelectedNodeId(newId)
    setSettingsOpen(true)
    setJustAddedNodeId(newId)

    // Pulse animation on palette item
    setPulsingItemId(signalDef.id)
    setTimeout(() => setPulsingItemId(null), 350)

    // Clear node-appear class after animation
    setTimeout(() => setJustAddedNodeId(null), 300)

    // Fit view
    setTimeout(() => {
      try {
        reactFlowInstance.fitView({ padding: 0.2, duration: 300 })
      } catch { /* fitView not available yet */ }
    }, 100)
  }, [nodes, edges, handleDetailChange, handleLabelChange, handleSellChange, handleParamChange, reactFlowInstance])

  // AI Coach: click-to-add helper via signal ID
  const clickSignal = useCallback((signalId: string) => {
    const allDefs = toolbarCategories.flatMap(c => c.items)
    const def = allDefs.find(d => d.id === signalId)
    if (def) handleClickToAdd(def)
  }, [toolbarCategories, handleClickToAdd])

  // AI Coach: smart step detection based on canvas state
  const coachCtx = useMemo(() => {
    const conditions = nodes.filter(n => n.type === 'conditionNode')
    const operators = nodes.filter(n => n.type === 'operatorNode')
    const actions = nodes.filter(n => n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode')
    const risk = nodes.filter(n => ['stopLossNode', 'takeProfitNode', 'riskControlNode', 'trailingStopNode'].includes(n.type || ''))
    const loops = nodes.filter(n => n.type === 'loopBackNode')

    type CoachCtx = {
      step: number
      title: string
      message: string
      suggestions: { label: string; desc: string; actionId: string }[]
    }

    // Step 1: No conditions yet
    if (conditions.length === 0) {
      return {
        step: 1,
        title: 'Start with a trigger',
        message: 'What should make the bot buy? Pick a condition that triggers your entry.',
        suggestions: [
          { label: 'Smart Money Buy', desc: 'Buy when top wallets buy', actionId: 'smart_money_buy' },
          { label: 'Volume Spike', desc: 'Buy on sudden volume', actionId: 'volume_spike' },
          { label: 'RSI Oversold', desc: 'Buy when RSI < 30', actionId: 'rsi' },
          { label: 'Price Dip', desc: 'Buy when price drops', actionId: 'price_drop' },
          { label: 'EMA Cross', desc: 'Buy on trend change', actionId: 'ema_cross' },
        ],
      } as CoachCtx
    }

    // Step 2: Has conditions but no operator (and more than 1 condition)
    if (conditions.length >= 2 && operators.length === 0) {
      return {
        step: 2,
        title: 'Connect your conditions',
        message: `You have ${conditions.length} conditions. How should they work together?`,
        suggestions: [
          { label: 'AND \u2014 All must be true', desc: 'Safer, fewer triggers', actionId: 'and_gate' },
          { label: 'OR \u2014 Any one triggers', desc: 'More triggers, more action', actionId: 'or_gate' },
        ],
      } as CoachCtx
    }

    // Step 3: Has conditions (maybe operator) but no action
    if (conditions.length > 0 && actions.length === 0) {
      return {
        step: 3,
        title: 'Add your buy action',
        message: 'Conditions are set. What should the bot do when they trigger?',
        suggestions: [
          { label: 'Market Buy', desc: 'Buy immediately at market price', actionId: 'market_buy' },
          { label: 'DCA Buy', desc: 'Dollar cost average in', actionId: 'dca_buy' },
          { label: 'Scale In', desc: 'Build position gradually', actionId: 'scale_in' },
        ],
      } as CoachCtx
    }

    // Step 4: Has action but no risk management
    if (actions.length > 0 && risk.length === 0) {
      return {
        step: 4,
        title: 'Protect your position',
        message: 'You have a buy action. Now add protection so you don\'t lose money.',
        suggestions: [
          { label: 'Stop Loss', desc: 'Exit if price drops X%', actionId: 'stop_loss' },
          { label: 'Trailing Stop', desc: 'Lock profits as price rises', actionId: 'trailing_stop' },
          { label: 'Take Profit', desc: 'Sell at target %', actionId: 'take_profit' },
          { label: 'Skip for now', desc: 'I\'ll add risk later', actionId: '' },
        ],
      } as CoachCtx
    }

    // Step 5: Has risk but no profit targets / sell action
    if (actions.length > 0 && risk.length > 0 && !nodes.some(n => n.type === 'profitLadderNode') && !nodes.some(n => n.data?.actionType === 'sell')) {
      return {
        step: 5,
        title: 'Set your profit targets',
        message: 'When do you take profit? How much do you sell?',
        suggestions: [
          { label: 'Sell 50% at profit', desc: 'Take half, let rest ride', actionId: 'sell_50' },
          { label: 'Profit Ladder', desc: 'Sell portions at multiple levels', actionId: 'profit_ladder' },
          { label: 'Sell 100%', desc: 'Exit fully at target', actionId: 'sell_100' },
        ],
      } as CoachCtx
    }

    // Step 6: Has everything but no loop
    if (actions.length > 0 && risk.length > 0 && loops.length === 0) {
      return {
        step: 6,
        title: 'Want it to repeat?',
        message: 'After selling, should the bot look for a new entry and buy again?',
        suggestions: [
          { label: 'Yes \u2014 Loop', desc: 'Sell \u2192 wait \u2192 rebuy \u2192 repeat', actionId: 'loop_action' },
          { label: 'Rebuy Dip', desc: 'Buy back on price dip', actionId: 'rebuy_dip' },
          { label: 'No \u2014 Done', desc: 'One-time trade', actionId: '' },
        ],
      } as CoachCtx
    }

    // Step 7: Strategy looks complete
    return {
      step: 7,
      title: 'Strategy ready!',
      message: `Your strategy has ${conditions.length} conditions, ${actions.length} actions, and ${risk.length} risk controls. You can deploy it now or keep customizing.`,
      suggestions: [
        { label: 'Add more conditions', desc: 'Refine your entry', actionId: '__set_tab_triggers' },
        { label: 'Add DCA', desc: 'Buy more on dips', actionId: 'dca_buy' },
        { label: 'Deploy Bot', desc: 'Go live!', actionId: '__deploy' },
      ],
    } as CoachCtx
  }, [nodes])

  // Coach suggestion click handler
  const handleCoachSuggestion = useCallback((actionId: string) => {
    if (!actionId) return
    if (actionId === '__set_tab_triggers') { setToolbarTab('triggers'); return }
    if (actionId === '__deploy') { setDeployModalOpen(true); return }
    clickSignal(actionId)
  }, [clickSignal, setToolbarTab, setDeployModalOpen])

  // Node click handler: open settings panel for existing node
  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id)
    setSettingsOpen(true)
  }, [])

  // Selected node derived state
  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null
    return nodes.find(n => n.id === selectedNodeId) || null
  }, [selectedNodeId, nodes])

  // Update node data field helper
  const updateNodeField = useCallback((field: string, value: unknown) => {
    if (!selectedNodeId) return
    setNodes(prev => prev.map(n =>
      n.id === selectedNodeId
        ? { ...n, data: { ...n.data, [field]: value } }
        : n
    ))
  }, [selectedNodeId])

  // Delete selected node
  const deleteSelectedNode = useCallback(() => {
    if (!selectedNodeId) return
    setNodes(prev => autoLayoutNodes(prev.filter(n => n.id !== selectedNodeId)))
    setEdges(prev => prev.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId))
    setSettingsOpen(false)
    setSelectedNodeId(null)
  }, [selectedNodeId])

  // Render settings panel content based on node type
  const renderNodeSettings = useCallback((node: Node | null): ReactElement | null => {
    if (!node) return null
    const fieldStyle: CSSProperties = {
      width: '100%', background: '#000000', border: '1px solid #1a1a1a', borderRadius: 6,
      padding: '8px 10px', fontSize: 13, color: '#e2e8f0', outline: 'none',
    }
    const labelStyle: CSSProperties = { fontSize: 11, color: '#666666', marginBottom: 4, marginTop: 10 }

    if (node.type === 'conditionNode') {
      const sig = allSignals.find(s => s.id === (node.data.signalId as string))
      const params = sig?.params || {}
      return (
        <div>
          {Object.keys(params).map(key => (
            <div key={key}>
              <div style={labelStyle}>{key}</div>
              {key === 'comparator' ? (
                <select value={(node.data[key] as string) || params[key]} onChange={e => updateNodeField(key, e.target.value)} style={fieldStyle}>
                  {['>', '<', '>=', '<=', '==', '!='].map(op => <option key={op} value={op}>{op}</option>)}
                </select>
              ) : key === 'expected' || key === 'boolean' ? (
                <select value={(node.data[key] as string) || params[key]} onChange={e => updateNodeField(key, e.target.value)} style={fieldStyle}>
                  <option value="true">true</option>
                  <option value="false">false</option>
                </select>
              ) : key === 'direction' ? (
                <select value={(node.data[key] as string) || params[key]} onChange={e => updateNodeField(key, e.target.value)} style={fieldStyle}>
                  <option value="up">Up</option>
                  <option value="down">Down</option>
                </select>
              ) : (
                <input value={(node.data[key] as string) || params[key]} onChange={e => updateNodeField(key, e.target.value)} style={fieldStyle} />
              )}
            </div>
          ))}
        </div>
      )
    }

    if (node.type === 'actionNode') {
      const isSellNode = node.data.actionCategory === 'sell' || node.data.actionType === 'sell'
      const currentSellPct = (node.data.sellPercent as number) || 100
      return (
        <div>
          <div style={labelStyle}>Action Type</div>
          <div style={{ fontSize: 13, color: '#e2e8f0', padding: '6px 0' }}>{node.data.actionType as string || 'buy'}</div>
          {isSellNode && (
            <>
              <div style={labelStyle}>Sell Percentage</div>
              <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
                {[10, 25, 50, 75, 100].map(pct => (
                  <button
                    key={pct}
                    onClick={() => {
                      updateNodeField('sellPercent', pct)
                      updateNodeField('detail', `${pct}%`)
                    }}
                    style={{
                      flex: 1, padding: '6px 0', borderRadius: 6, fontSize: 12, fontWeight: 700,
                      border: currentSellPct === pct ? `1px solid ${PURPLE}` : '1px solid #1a1a1a',
                      background: currentSellPct === pct ? `${PURPLE}25` : '#000000',
                      color: currentSellPct === pct ? PURPLE : '#666666',
                      cursor: 'pointer',
                    }}
                  >{pct}%</button>
                ))}
              </div>
            </>
          )}
          <div style={labelStyle}>Custom Amount ($)</div>
          <input value={(node.data.customAmount as string) || ''} onChange={e => updateNodeField('customAmount', e.target.value)} placeholder="e.g. 500" style={fieldStyle} />
        </div>
      )
    }

    if (node.type === 'dcaNode') {
      return (
        <div>
          <div style={labelStyle}>DCA Trigger % Drop</div>
          <input value={(node.data.dcaTriggerDrop as string) || '10'} onChange={e => updateNodeField('dcaTriggerDrop', e.target.value)} style={fieldStyle} />
          <div style={labelStyle}>DCA Amount % of Capital</div>
          <input value={(node.data.dcaPercent as string) || '20'} onChange={e => updateNodeField('dcaPercent', e.target.value)} style={fieldStyle} />
          <div style={labelStyle}>Max DCA Count</div>
          <input value={(node.data.maxDcaCount as string) || '3'} onChange={e => updateNodeField('maxDcaCount', e.target.value)} style={fieldStyle} />
        </div>
      )
    }

    if (node.type === 'rebuyDipNode') {
      return (
        <div>
          <div style={labelStyle}>Dip % to Trigger</div>
          <input value={(node.data.dipPercent as string) || '20'} onChange={e => updateNodeField('dipPercent', e.target.value)} style={fieldStyle} />
          <div style={labelStyle}>Rebuy % of Capital</div>
          <input value={(node.data.rebuyPercent as string) || '20'} onChange={e => updateNodeField('rebuyPercent', e.target.value)} style={fieldStyle} />
          <div style={labelStyle}>Max Rebuys</div>
          <input value={(node.data.maxRebuys as string) || '3'} onChange={e => updateNodeField('maxRebuys', e.target.value)} style={fieldStyle} />
          <div style={labelStyle}>Cooldown (min)</div>
          <input value={(node.data.cooldownMinutes as string) || '30'} onChange={e => updateNodeField('cooldownMinutes', e.target.value)} style={fieldStyle} />
        </div>
      )
    }

    if (node.type === 'profitLadderNode') {
      return (
        <div>
          <div style={labelStyle}>Profit Ladder Levels</div>
          <div style={{ fontSize: 12, color: '#888888', padding: '6px 0' }}>Edit levels directly on the canvas node.</div>
        </div>
      )
    }

    if (node.type === 'takeProfitNode') {
      return (
        <div>
          <div style={labelStyle}>Profit Target %</div>
          <input value={(node.data.percent as string) || '20'} onChange={e => { updateNodeField('percent', e.target.value); updateNodeField('detail', `+${e.target.value}%`) }} style={fieldStyle} />
        </div>
      )
    }

    if (node.type === 'stopLossNode') {
      return (
        <div>
          <div style={labelStyle}>Stop Loss %</div>
          <input value={(node.data.percent as string) || '10'} onChange={e => { updateNodeField('percent', e.target.value); updateNodeField('detail', `-${e.target.value}%`) }} style={fieldStyle} />
        </div>
      )
    }

    if (node.type === 'waitNode') {
      return (
        <div>
          <div style={labelStyle}>Wait Duration (minutes)</div>
          <input value={(node.data.waitMinutes as string) || '30'} onChange={e => updateNodeField('waitMinutes', e.target.value)} style={fieldStyle} />
        </div>
      )
    }

    if (node.type === 'riskControlNode') {
      const fields = [
        { key: 'maxTradeSize', label: 'Max Trade Size ($)' },
        { key: 'maxPositionSize', label: 'Max Position Size ($)' },
        { key: 'maxDailyLoss', label: 'Max Daily Loss ($)' },
        { key: 'maxOpenPositions', label: 'Max Open Positions' },
        { key: 'maxTradesPerDay', label: 'Max Trades/Day' },
        { key: 'maxGasSpend', label: 'Max Gas Spend ($)' },
      ]
      return (
        <div>
          {fields.map(f => (
            <div key={f.key}>
              <div style={labelStyle}>{f.label}</div>
              <input value={(node.data[f.key] as string) || ''} onChange={e => updateNodeField(f.key, e.target.value)} style={fieldStyle} />
            </div>
          ))}
        </div>
      )
    }

    if (node.type === 'loopBackNode') {
      return (
        <div>
          <div style={labelStyle}>Loop Configuration</div>
          <div style={{ fontSize: 12, color: '#888888', padding: '6px 0' }}>This node loops back to the first action in the flow.</div>
        </div>
      )
    }

    if (node.type === 'operatorNode') {
      return (
        <div>
          <div style={labelStyle}>Operator</div>
          <select value={(node.data.label as string) || 'AND'} onChange={e => updateNodeField('label', e.target.value)} style={fieldStyle}>
            <option value="AND">AND</option>
            <option value="OR">OR</option>
          </select>
        </div>
      )
    }

    if (node.type === 'multiTokenNode') {
      return (
        <div>
          <div style={labelStyle}>Token Scope</div>
          <select value={(node.data.scope as string) || 'Current Token'} onChange={e => updateNodeField('scope', e.target.value)} style={fieldStyle}>
            {['Current Token', '3 Tokens', '5 Tokens', '10 Tokens', 'Custom Basket', 'Watchlist'].map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      )
    }

    return (
      <div>
        <div style={{ fontSize: 12, color: '#888888', padding: '6px 0' }}>No additional settings for this node type.</div>
      </div>
    )
  }, [updateNodeField])

  // Inject callbacks into nodes
  useEffect(() => {
    setNodes(nds => {
      let changed = false
      const updated = nds.map(n => {
        let nodeChanged = false
        const newData = { ...n.data }

        if (n.type === 'conditionNode' && !n.data.onDetailChange) {
          newData.onDetailChange = (detail: string) => handleDetailChange(n.id, detail)
          nodeChanged = true
        }
        if (n.type === 'operatorNode' && !n.data.onLabelChange) {
          newData.onLabelChange = (label: string) => handleLabelChange(n.id, label)
          nodeChanged = true
        }
        if (n.type === 'actionNode' && !n.data.onSellChange) {
          newData.onSellChange = (pct: number, amt: string) => handleSellChange(n.id, pct, amt)
          nodeChanged = true
        }
        if ((n.type === 'takeProfitNode' || n.type === 'stopLossNode') && !n.data.onDetailChange) {
          newData.onDetailChange = (detail: string) => handleDetailChange(n.id, detail)
          nodeChanged = true
        }
        // Inject param change callback for new specialized nodes
        const specializedTypes = ['dcaNode', 'rebuyDipNode', 'profitLadderNode', 'riskControlNode', 'multiTokenNode', 'waitNode']
        if (specializedTypes.includes(n.type || '') && !n.data.onParamChange) {
          newData.onParamChange = (key: string, value: string) => handleParamChange(n.id, key, value)
          nodeChanged = true
        }
        if (!n.data.onDelete) {
          newData.onDelete = () => {
            setNodes(prev => autoLayoutNodes(prev.filter(nn => nn.id !== n.id)))
            setEdges(prev => prev.filter(e => e.source !== n.id && e.target !== n.id))
          }
          nodeChanged = true
        }

        if (nodeChanged) {
          changed = true
          return { ...n, data: newData }
        }
        return n
      })
      return changed ? updated : nds
    })
  }, [nodes.length, handleDetailChange, handleLabelChange, handleSellChange, handleParamChange])

  // Prefill from Copy Trading scanner
  useEffect(() => {
    const prefill = localStorage.getItem('dexstreet_prefill_strategy')
    if (prefill) {
      try {
        const data = JSON.parse(prefill)
        const pfNodes: Node[] = [
          { id: 'pf-c1', type: 'conditionNode', position: { x: 50, y: 80 }, data: { label: 'Smart Money Buy', detail: `count >= 1, within 30m (from ${data.token_symbol || 'scan'})`, signalId: 'smart_money_buy' } },
          { id: 'pf-op1', type: 'operatorNode', position: { x: 300, y: 90 }, data: { label: 'AND' } },
          { id: 'pf-c2', type: 'conditionNode', position: { x: 50, y: 200 }, data: { label: 'Contract Risk', detail: '< 40', signalId: 'contract_risk' } },
          { id: 'pf-op2', type: 'operatorNode', position: { x: 300, y: 210 }, data: { label: 'AND' } },
          { id: 'pf-c3', type: 'conditionNode', position: { x: 50, y: 320 }, data: { label: 'Liquidity Increase', detail: '> 20%', signalId: 'liquidity_increase' } },
          { id: 'pf-a1', type: 'actionNode', position: { x: 500, y: 150 }, data: { label: 'Market Buy', detail: '$500 max', actionType: 'buy' } },
        ]
        const pfEdges: Edge[] = [
          makeEdge('pf-c1', 'pf-op1'), makeEdge('pf-c2', 'pf-op1'),
          makeEdge('pf-op1', 'pf-op2'), makeEdge('pf-c3', 'pf-op2'),
          makeEdge('pf-op2', 'pf-a1'),
        ]
        setNodes(attachOnDelete(pfNodes))
        setEdges(pfEdges)
        setStrategyName(`Copy: ${(data.wallet_address || '').slice(0, 10) || 'Scanned Wallet'}`)
        setStrategyDesc(`Auto-generated from trader scan. Found on ${data.token_symbol || 'token'} with ${data.pnl_pct || 0}% PnL.`)
        setCodeText(nodesToCode(pfNodes, pfEdges))
        localStorage.removeItem('dexstreet_prefill_strategy')
        showToast({ type: 'success', message: 'Strategy pre-filled from trader scan!' })
      } catch { /* ignore parse errors */ }
    }
  }, [])

  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const signalId = event.dataTransfer.getData('application/signal-id')
    const signal = allSignals.find(s => s.id === signalId)
    if (!signal || !reactFlowWrapper.current) return

    const bounds = reactFlowWrapper.current.getBoundingClientRect()
    const x = event.clientX - bounds.left - 85
    const y = event.clientY - bounds.top - 30

    const newId = `dropped_${nodeIdCounter.current++}`
    const paramStr = Object.entries(signal.params).map(([k, v]) => `${k}: ${v}`).join(', ')

    let rfNodeType = 'conditionNode'
    const labelText = signal.name
    const detailText = paramStr
    const extraData: Record<string, unknown> = { signalId: signal.id }

    if (signal.nodeType === 'monitor') {
      rfNodeType = 'monitorNode'
      extraData.detail = 'Watching P&L'
    } else if (signal.nodeType === 'loop') {
      rfNodeType = 'loopBackNode'
    } else if (signal.nodeType === 'stop') {
      rfNodeType = 'stopNode'
    } else if (signal.nodeType === 'takeProfit') {
      rfNodeType = 'takeProfitNode'
      extraData.percent = signal.params.percent || '20'
      extraData.detail = `+${signal.params.percent || '20'}%`
    } else if (signal.nodeType === 'stopLoss') {
      rfNodeType = 'stopLossNode'
      extraData.percent = signal.params.percent || '10'
      extraData.detail = `-${signal.params.percent || '10'}%`
    } else if (signal.nodeType === 'action') {
      rfNodeType = 'actionNode'
      extraData.actionType = signal.actionCategory === 'sell' ? 'sell' : 'buy'
      extraData.actionCategory = signal.actionCategory
      if (signal.params.sellPercent) extraData.sellPercent = Number(signal.params.sellPercent)
    } else if (signal.nodeType === 'dca') {
      rfNodeType = 'dcaNode'
      extraData.dcaTriggerDrop = signal.params.dcaTriggerDrop || '10'
      extraData.dcaPercent = signal.params.dcaPercent || '20'
      extraData.maxDcaCount = signal.params.maxDcaCount || '3'
    } else if (signal.nodeType === 'rebuyDip') {
      rfNodeType = 'rebuyDipNode'
      extraData.dipPercent = signal.params.dipPercent || '20'
      extraData.rebuyPercent = signal.params.rebuyPercent || '20'
      extraData.maxRebuys = signal.params.maxRebuys || '3'
      extraData.cooldownMinutes = signal.params.cooldownMinutes || '30'
    } else if (signal.nodeType === 'profitLadder') {
      rfNodeType = 'profitLadderNode'
      extraData.levels = [
        { target: '25', sell: '25' },
        { target: '50', sell: '25' },
        { target: '100', sell: '50' },
      ]
    } else if (signal.nodeType === 'riskControl') {
      rfNodeType = 'riskControlNode'
    } else if (signal.nodeType === 'multiToken') {
      rfNodeType = 'multiTokenNode'
      extraData.scope = 'Current Token'
    } else if (signal.nodeType === 'wait') {
      rfNodeType = 'waitNode'
      extraData.waitMinutes = signal.params.waitMinutes || '30'
    } else if (signal.nodeType === 'not') {
      rfNodeType = 'notNode'
    } else if (signal.nodeType === 'ifElse') {
      rfNodeType = 'ifElseNode'
    } else if (signal.nodeType === 'operator') {
      rfNodeType = 'operatorNode'
      extraData.label = signal.name
    }

    const newNode: Node = {
      id: newId,
      type: rfNodeType,
      position: { x, y },
      data: {
        label: rfNodeType === 'operatorNode' ? (extraData.label || labelText) : labelText,
        detail: extraData.detail ?? detailText,
        ...extraData,
        onDelete: () => {
          setNodes(prev => autoLayoutNodes(prev.filter(n => n.id !== newId)))
          setEdges(prev => prev.filter(e => e.source !== newId && e.target !== newId))
        },
        ...(rfNodeType === 'conditionNode' ? { onDetailChange: (detail: string) => handleDetailChange(newId, detail) } : {}),
        ...(rfNodeType === 'operatorNode' ? { onLabelChange: (label: string) => handleLabelChange(newId, label) } : {}),
        ...(['dcaNode', 'rebuyDipNode', 'profitLadderNode', 'riskControlNode', 'multiTokenNode', 'waitNode'].includes(rfNodeType)
          ? { onParamChange: (key: string, value: string) => handleParamChange(newId, key, value) }
          : {}),
      },
    }
    setNodes(nds => [...nds, newNode])
  }, [handleDetailChange, handleLabelChange, handleParamChange])

  const attachOnDelete = (inputNodes: Node[]): Node[] =>
    inputNodes.map(n => ({
      ...n,
      data: {
        ...n.data,
        onDelete: () => {
          setNodes(prev => autoLayoutNodes(prev.filter(nn => nn.id !== n.id)))
          setEdges(prev => prev.filter(e => e.source !== n.id && e.target !== n.id))
        },
      },
    }))

  const loadTemplate = (t: TemplateStrategy) => {
    setNodes(attachOnDelete(t.nodes))
    setEdges(t.edges)
    setStrategyName(t.name)
    setStrategyDesc(t.description)
    setCodeText(nodesToCode(t.nodes, t.edges))
    setActiveStep(1)
  }

  const handleCodeChange = (newCode: string) => {
    setCodeText(newCode)
    const parsed = codeToNodes(newCode)
    setNodes(attachOnDelete(parsed.nodes))
    setEdges(parsed.edges)
  }

  const handlePromptSubmit = () => {
    if (!promptText.trim()) return
    setPromptLoading(true)
    setTimeout(() => {
      const parsed = parsePromptToNodes(promptText)
      if (parsed) {
        setNodes(attachOnDelete(parsed.nodes))
        setEdges(parsed.edges)
        setStrategyName('AI Generated Strategy')
        setStrategyDesc(promptText)
        setCodeText(nodesToCode(parsed.nodes, parsed.edges))
        setActiveStep(1)
        setPromptLoading(false)
        showToast({ type: 'success', message: 'Loop strategy generated from prompt!' })
      } else {
        const t = templates[0]
        setNodes(attachOnDelete(t.nodes))
        setEdges(t.edges)
        setStrategyName('AI Generated Strategy')
        setStrategyDesc(promptText)
        setCodeText(nodesToCode(t.nodes, t.edges))
        setActiveStep(1)
        setPromptLoading(false)
      }

      // Parse token, chain, amount from prompt text
      const promptLower = promptText.toLowerCase()
      let parsedToken = ''
      let parsedChain = 'ethereum'
      let parsedAmount = '500'

      const tokenPatterns = ['pepe', 'bonk', 'sol', 'eth', 'wif', 'jup', 'shib', 'link', 'uni', 'rndr']
      for (const tk of tokenPatterns) {
        if (promptLower.includes(tk)) { parsedToken = tk.toUpperCase(); break }
      }

      if (promptLower.includes('solana') || promptLower.includes(' sol ')) parsedChain = 'solana'
      else if (promptLower.includes('base')) parsedChain = 'base'
      else if (promptLower.includes('bsc') || promptLower.includes('binance')) parsedChain = 'bsc'

      const amountMatch = promptLower.match(/\$(\d[\d,]*)/)
      if (amountMatch) parsedAmount = amountMatch[1].replace(',', '')

      setPromptConfig(prev => ({
        ...prev,
        token: parsedToken,
        chain: parsedChain,
        amount: parsedAmount,
      }))
      setPromptConfigOpen(true)
    }, 1500)
  }

  // Load user's saved strategies on mount
  useEffect(() => {
    const token = localStorage.getItem('dexstreet_token')
    if (!token) return
    listStrategies().then((res: any) => {
      const list = Array.isArray(res) ? res : res?.strategies || res?.data || []
      setSavedStrategies(list)
    }).catch(() => {})
  }, [])

  // Track unsaved changes
  useEffect(() => { setHasUnsavedChanges(true) }, [nodes, edges])

  // Auto-save every 60 seconds if there are changes
  useEffect(() => {
    if (!hasUnsavedChanges || nodes.length === 0) return
    const timer = setTimeout(() => {
      handleSaveStrategy(true) // silent auto-save
    }, 60000)
    return () => clearTimeout(timer)
  }, [hasUnsavedChanges, nodes, edges])

  const handleSaveStrategy = async (silent = false) => {
    setSaving(true)
    try {
      const ir = {
        name: strategyName || 'Untitled Strategy',
        description: strategyDesc,
        chain: selectedChain,
        canvas_state: {
          nodes: nodes.map(n => ({ ...n, data: { ...n.data, icon: undefined, onDetailChange: undefined, onSellChange: undefined, onLabelChange: undefined } })),
          edges,
        },
        conditions: nodes.filter(n => n.type === 'conditionNode').map(c => ({
          signal_id: c.data.signalId,
          label: c.data.label,
          params: c.data.detail,
        })),
        actions: nodes.filter(n => n.type === 'actionNode').map(a => ({
          type: a.data.actionType,
          label: a.data.label,
          detail: a.data.detail,
          sellPercent: a.data.sellPercent,
        })),
        risk_limits: {
          max_trade_size: Number(maxTradeSize) || 500,
          daily_cap: Number(dailyCap) || 2000,
          stop_loss_pct: Number(stopLoss) || 25,
          slippage_pct: Number(slippage) || 3,
        },
        paper_trade: paperTrade,
        strategy_json: strategyJSON,
      }

      if (currentStrategyId) {
        await updateStrategy(currentStrategyId, ir)
      } else {
        const res = await createStrategy(ir) as any
        if (res?.id) setCurrentStrategyId(res.id)
      }

      setLastSavedAt(new Date())
      setHasUnsavedChanges(false)
      if (!silent) showToast({ type: 'success', message: 'Strategy saved!' })

      // Refresh list
      listStrategies().then((res: any) => {
        setSavedStrategies(Array.isArray(res) ? res : res?.strategies || res?.data || [])
      }).catch(() => {})
    } catch {
      if (!silent) showToast({ type: 'error', message: 'Failed to save strategy' })
    }
    setSaving(false)
  }

  const handleLoadStrategy = async (id: string) => {
    try {
      const res = await getStrategy(id) as any
      if (!res) return

      setCurrentStrategyId(id)
      setStrategyName(res.name || '')
      setStrategyDesc(res.description || '')
      if (res.chain) setSelectedChain(res.chain)

      // Restore canvas state if saved
      const canvas = res.ir_json?.canvas_state || res.canvas_state
      if (canvas?.nodes && canvas?.edges) {
        setNodes(attachOnDelete(canvas.nodes as Node[]))
        setEdges(canvas.edges)
      }

      setLoadMenuOpen(false)
      setHasUnsavedChanges(false)
      setLastSavedAt(new Date(res.updated_at || res.created_at))
      showToast({ type: 'success', message: `Loaded: ${res.name}` })

      setTimeout(() => {
        try { reactFlowInstance?.fitView({ padding: 0.2, duration: 300 }) } catch {}
      }, 200)
    } catch {
      showToast({ type: 'error', message: 'Failed to load strategy' })
    }
  }

  const handleClearBoard = () => {
    if (!clearConfirm && nodes.length > 0) {
      setClearConfirm(true)
      setTimeout(() => setClearConfirm(false), 3000) // reset after 3s
      return
    }
    setNodes([])
    setEdges([])
    setCurrentStrategyId(null)
    setStrategyName('')
    setStrategyDesc('')
    setLastSavedAt(null)
    setHasUnsavedChanges(false)
    setClearConfirm(false)
    showToast({ type: 'info', message: 'Board cleared' })
  }

  const handleBacktest = async () => {
    setBacktesting(true)
    try {
      const conditions = nodes.filter(n => n.type === 'conditionNode')
      const res = await apiPost('/backtests/preview', {
        strategy_name: strategyName,
        conditions: conditions.map(c => ({
          signal_id: c.data.signalId,
          label: c.data.label,
          params: c.data.detail,
        })),
        max_trade_size: Number(maxTradeSize) || 500,
        stop_loss_pct: Number(stopLoss) || 25,
      })
      if (res && !res.error && res.roi !== undefined) {
        setBacktestResults({
          roi: `${res.roi >= 0 ? '+' : ''}${Number(res.roi).toFixed(0)}%`,
          winRate: `${Number(res.win_rate || 0).toFixed(0)}%`,
          trades: String(res.trade_count || 0),
          maxDrawdown: `${res.max_drawdown >= 0 ? '-' : ''}${Math.abs(Number(res.max_drawdown || 0)).toFixed(0)}%`,
        })
      }
    } catch {
      // Keep existing backtest results (mock) on failure
    }
    setBacktesting(false)
  }

  const toggleCategory = (label: string) => {
    setCollapsedCats(prev => ({ ...prev, [label]: !prev[label] }))
  }

  /* ---- Derive summary logic from actual edges ---- */
  const conditionsList = nodes.filter(n => n.type === 'conditionNode')
  const actionsList = nodes.filter(n => n.type === 'actionNode')
  const monitorsList = nodes.filter(n => n.type === 'monitorNode')
  const loopsList = nodes.filter(n => n.type === 'loopBackNode')
  const stopsList = nodes.filter(n => n.type === 'stopNode')
  const tpList = nodes.filter(n => n.type === 'takeProfitNode')
  const slList = nodes.filter(n => n.type === 'stopLossNode')
  const dcaList = nodes.filter(n => n.type === 'dcaNode')
  const rebuyList = nodes.filter(n => n.type === 'rebuyDipNode')
  const ladderList = nodes.filter(n => n.type === 'profitLadderNode')
  const riskCtrlList = nodes.filter(n => n.type === 'riskControlNode')
  const waitList = nodes.filter(n => n.type === 'waitNode')

  const conditionOperatorMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const edge of edges) {
      const targetNode = nodes.find(n => n.id === edge.target)
      const sourceNode = nodes.find(n => n.id === edge.source)
      if (sourceNode?.type === 'conditionNode' && targetNode?.type === 'operatorNode') {
        map[sourceNode.id] = (targetNode.data.label as string) || 'AND'
      }
    }
    return map
  }, [edges, nodes])

  /* ---- Deploy Quick Bot ---- */
  const deployQuickBot = async () => {
    const bot = presetBots.find(b => b.id === quickBot)
    if (!bot) return

    const ir: Record<string, any> = {
      name: `${bot.name} - ${quickConfig.token || 'Custom'}`,
      description: bot.desc,
      chain: quickConfig.chain,
      version: 2,
      groups: [],
      actions: [{ type: 'market_buy', amount: quickConfig.buyAmount }],
      risk_guard: { stopLoss: Number(quickConfig.stopLoss) },
    }

    if (quickBot === 'scalp') {
      ir.groups = [{ id: 'g1', logic: 'ALL', conditions: [{ signal: 'volume_spike', multiple: '2' }] }]
      ir.position_management = { profitTargets: [{ target: Number(quickConfig.takeProfit), sellPercent: 100 }] }
    } else if (quickBot === 'dca') {
      ir.groups = [{ id: 'g1', logic: 'ALL', conditions: [{ signal: 'price_drop', percent: quickConfig.dcaTrigger }] }]
      ir.position_management = { dca: { triggerPercent: Number(quickConfig.dcaTrigger), amountPercent: Number(quickConfig.dcaAmount), maxCount: Number(quickConfig.dcaDips) } }
    } else if (quickBot === 'copy') {
      ir.groups = [{ id: 'g1', logic: 'ALL', conditions: [{ signal: 'smart_money_buy', wallet: quickConfig.walletAddress }] }]
      ir.actions[0].matchPercent = Number(quickConfig.matchPercent)
    } else if (quickBot === 'moon') {
      ir.groups = [{ id: 'g1', logic: 'ALL', conditions: [{ signal: 'buy_pressure', ratio: '>1.5' }] }]
      ir.position_management = { profitTargets: quickConfig.ladderLevels.map(l => ({ target: Number(l.target), sellPercent: Number(l.sell) })) }
    } else if (quickBot === 'safety') {
      ir.groups = [{ id: 'g1', logic: 'ANY', conditions: [{ signal: 'developer_selling', expected: 'true' }, { signal: 'liquidity_removed', expected: 'true' }, { signal: 'rug_probability', comparator: '>', value: '70' }] }]
      ir.actions = [{ type: 'emergency_exit' }]
      ir.risk_guard.emergencyExit = { triggers: ['developer_selling', 'liquidity_removed'] }
    }

    await createStrategy(ir)
    showToast({ type: 'success', message: 'Bot deployed!' })

    // Build human-readable summary
    const summaryLines: string[] = []
    summaryLines.push(`Buy $${quickConfig.buyAmount} ${quickConfig.token || 'token'} ${bot.name === 'Scalp Bot' ? 'when volume spikes' : bot.name === 'DCA Bot' ? 'when price dips' : bot.name === 'Copy Wallet' ? 'when target wallet buys' : bot.name === 'Moon Bag' ? 'when buy pressure detected' : 'when risk detected'}`)
    if (quickBot === 'scalp') summaryLines.push(`Take profit: sell 100% at +${quickConfig.takeProfit}%`)
    if (quickBot === 'moon') summaryLines.push(`Profit ladder: ${quickConfig.ladderLevels.map(l => `sell ${l.sell}% at +${l.target}%`).join(', ')}`)
    if (quickBot === 'dca') summaryLines.push(`DCA $${quickConfig.dcaAmount} if dips ${quickConfig.dcaTrigger}% (max ${quickConfig.dcaDips}x)`)
    if (quickBot === 'copy') summaryLines.push(`Match ${quickConfig.matchPercent}% of wallet trades`)
    if (quickBot === 'safety') summaryLines.push(`Emergency exit on rug/whale dump`)
    summaryLines.push(`Stop loss: -${quickConfig.stopLoss}%`)
    setDeployedStrategy({
      name: `${bot.name} - ${quickConfig.token || 'Custom'}`,
      chain: quickConfig.chain,
      summary: summaryLines.join('\n'),
    })
  }

  /* ---- Deploy Coach strategy ---- */
  const deployCoachStrategy = async () => {
    const ir = coachToStrategy(coachAnswers)
    await createStrategy(ir)
    showToast({ type: 'success', message: 'Bot deployed!' })

    // Build human-readable summary from coach answers
    const a = coachAnswers
    const triggerLabels: Record<string, string> = { smart_money: 'when smart money buys', price_dip: 'when price dips', volume_spike: 'when volume spikes', ai_decides: 'when AI decides (multi-signal)' }
    const amountLabels: Record<string, string> = { match_whale: 'match whale amount', half_whale: '50% of whale', '100': '$100', '500': '$500', '1000': '$1,000', percent_5: '5% of wallet', scale_confidence: 'scale with confidence' }
    const sellLabels: Record<string, string> = { quick_10: 'sell 100% at +10%', moderate_25: 'sell at +25%', moon_bag: 'sell 50% at +50%, rest at +100%', ladder: 'ladder out at multiple levels', trailing: 'trailing stop' }
    const riskLabels: Record<string, string> = { stop_10: '-10%', stop_15: '-15%', dca_down: 'DCA down + stop', rug_exit: 'emergency exit on rug', all: 'stop + DCA + rug exit' }
    const summaryLines: string[] = []
    summaryLines.push(`Buy ${amountLabels[a.buyAmount] || a.buyAmount} ${a.token || 'token'} ${triggerLabels[a.buyTrigger] || ''}`)
    summaryLines.push(`Take profit: ${sellLabels[a.sellStrategy] || '-'}`)
    summaryLines.push(`Stop loss: ${riskLabels[a.riskStrategy] || '-'}`)
    summaryLines.push(`Loop: ${a.loopEnabled ? `yes, up to ${a.maxLoops} times` : 'no'}`)
    setDeployedStrategy({
      name: `Coach Strategy - ${a.token || 'Custom'}`,
      chain: a.chain,
      summary: summaryLines.join('\n'),
    })
  }

  /* ---- Coach summary labels ---- */
  const coachSummary = useMemo(() => {
    const a = coachAnswers
    const triggerLabels: Record<string, string> = { smart_money: 'when smart money buys', price_dip: 'when price dips', volume_spike: 'when volume spikes', ai_decides: 'when AI decides (multi-signal)' }
    const amountLabels: Record<string, string> = { match_whale: 'match whale amount', half_whale: '50% of whale', '100': '$100', '500': '$500', '1000': '$1,000', percent_5: '5% of wallet', scale_confidence: 'scale with confidence' }
    const sellLabels: Record<string, string> = { scalp_05: '+0.5% scalp', scalp_1: '+1% scalp', scalp_2: '+2% scalp', quick_10: '+10% scalp', moderate_25: '+25% moderate', moon_bag: '+50%/+100% moon', ladder: 'ladder out', trailing: 'trailing stop' }
    const riskLabels: Record<string, string> = { stop_10: 'stop loss -10%', stop_15: 'stop loss -15%', dca_down: 'DCA down', rug_exit: 'emergency exit on rug', all: 'stop + DCA + rug exit' }
    return {
      trigger: triggerLabels[a.buyTrigger] || '-',
      amount: amountLabels[a.buyAmount] || a.buyAmount || '-',
      sell: sellLabels[a.sellStrategy] || '-',
      risk: riskLabels[a.riskStrategy] || '-',
    }
  }, [coachAnswers])

  /* ---- Backtest preview auto-run on coach review step ---- */
  useEffect(() => {
    if (builderMode === 'coach' && coachStep === COACH_TOTAL_STEPS + 1) {
      setCoachBacktestLoading(true)
      const ir = coachToStrategy(coachAnswers)
      apiPost('/strategies/backtest-preview', {
        chain: coachAnswers.chain,
        token_address: coachAnswers.token,
        ...ir,
      }).then((res: any) => {
        if (res && !res.error) {
          setCoachBacktest({
            roi: res.roi || res.total_return || '+0%',
            winRate: res.win_rate || res.winRate || '0%',
            trades: String(res.total_trades || res.trades || '0'),
            maxDrawdown: res.max_drawdown || res.maxDrawdown || '0%',
            chartData: res.equity_curve || res.chart || [],
          })
        }
      }).catch(() => {}).finally(() => setCoachBacktestLoading(false))
    }
  }, [builderMode, coachStep])

  /* ---- AI token analysis on coach step 2 ---- */
  useEffect(() => {
    if (builderMode === 'coach' && coachStep === 2 && coachAnswers.token) {
      setAnalyzingToken(true)
      apiPost('/strategies/analyze-token', {
        chain: coachAnswers.chain,
        token_address: coachAnswers.token,
      }).then((res: any) => {
        if (res && !res.error) {
          setTokenAnalysis(res)
        }
      }).catch(() => {}).finally(() => setAnalyzingToken(false))
    }
  }, [builderMode, coachStep, coachAnswers.token])

  /* ---- Scanner prefill on mount ---- */
  useEffect(() => {
    const prefill = localStorage.getItem('dexstreet_coach_prefill')
    if (prefill) {
      try {
        const data = JSON.parse(prefill)
        setCoachAnswers(prev => ({
          ...prev,
          token: data.token || '',
          chain: data.chain || 'ethereum',
          buyTrigger: data.buyTrigger || 'smart_money',
          buyAmount: data.buyAmount || '500',
          sellStrategy: data.sellStrategy || 'moderate_25',
          riskStrategy: data.riskStrategy || 'all',
        }))
        setBuilderMode('coach')
        setCoachStep(2)
        localStorage.removeItem('dexstreet_coach_prefill')
        showToast({ type: 'info', message: 'Pre-filled from scanner — review and customize' })
      } catch {}
    }
  }, [])

  /* ---- Coach "Open in Canvas" ---- */
  const openCoachInCanvas = () => {
    const ir = coachToStrategy(coachAnswers)
    // Build nodes from IR
    const newNodes: Node[] = []
    const newEdges: Edge[] = []
    let nid = 1

    // Add condition nodes from groups
    if (ir.groups && ir.groups[0]) {
      const g = ir.groups[0]
      const opLabel = g.logic || 'ALL'
      const opId = `op${nid++}`
      if (g.conditions.length > 1) {
        newNodes.push({ id: opId, type: 'operatorNode', position: { x: 300, y: 150 }, data: { label: opLabel === 'ALL' ? 'AND' : 'OR' } })
      }
      g.conditions.forEach((c: any, i: number) => {
        const cid = `c${nid++}`
        const sig = allSignals.find(s => s.id === c.signal)
        const detail = Object.entries(c).filter(([k]) => k !== 'signal').map(([k, v]) => `${k}: ${v}`).join(', ')
        newNodes.push({ id: cid, type: 'conditionNode', position: { x: 50, y: 80 + i * 120 }, data: { label: sig?.name || c.signal, detail, signalId: c.signal } })
        if (g.conditions.length > 1) newEdges.push(makeEdge(cid, opId))
      })
      // Action node
      const aid = `a${nid++}`
      const buyAction = ir.actions?.[0]
      newNodes.push({ id: aid, type: 'actionNode', position: { x: 500, y: 150 }, data: { label: buyAction?.type === 'emergency_exit' ? 'Emergency Exit' : 'Market Buy', detail: buyAction?.amount ? `$${buyAction.amount}` : '', actionType: buyAction?.type === 'emergency_exit' ? 'sell' : 'buy' } })
      if (g.conditions.length > 1) {
        newEdges.push(makeEdge(opId, aid))
      } else if (newNodes.length > 0) {
        const firstCond = newNodes.find(n => n.type === 'conditionNode')
        if (firstCond) newEdges.push(makeEdge(firstCond.id, aid))
      }
    }

    setNodes(autoLayoutNodes(newNodes))
    setEdges(newEdges)
    setStrategyName(ir.name || 'Coach Strategy')
    setSelectedChain(coachAnswers.chain)
    setBuilderMode('advanced')
    setCameFromCoachOrDeploy(true)
    setShowAnnotations(true)
  }

  const steps = [
    { num: 0, label: 'Add Conditions', desc: 'Choose signals' },
    { num: 1, label: 'Build Your Logic', desc: 'Connect with AND/OR' },
    { num: 2, label: 'Summary & Test', desc: 'Review and backtest' },
  ]

  return (
    <div style={{ padding: '24px 28px', background: '#000000', minHeight: '100vh', color: '#e2e8f0' }}>

      {/* ============================================================ */}
      {/*  POST-DEPLOY SUCCESS SCREEN                                    */}
      {/* ============================================================ */}
      {deployedStrategy && (
        <div style={{ maxWidth: 500, margin: '60px auto', padding: '0 20px', textAlign: 'center' }}>
          {/* Success checkmark */}
          <div style={{
            width: 72, height: 72, margin: '0 auto 20px', borderRadius: '50%',
            background: '#00d4aa18', border: '2px solid #00d4aa40',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2.5" strokeLinecap="round"><path d="M5 13l4 4L19 7"/></svg>
          </div>

          <h2 style={{ fontSize: 22, fontWeight: 800, color: '#e2e8f0', marginBottom: 6 }}>Bot Deployed Successfully</h2>
          <p style={{ fontSize: 14, color: '#888888', marginBottom: 24 }}>
            {deployedStrategy.name} is now live on {deployedStrategy.chain}
          </p>

          {/* Strategy summary card */}
          <div style={{
            background: '#0a0a0a', border: '1px solid #1a1a1a', borderRadius: 12,
            padding: 20, textAlign: 'left', marginBottom: 24, fontSize: 13, color: '#888888', lineHeight: 1.8,
            whiteSpace: 'pre-line',
          }}>
            {deployedStrategy.summary}
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button onClick={() => { window.location.href = '/bots' }} style={{
              width: '100%', padding: '12px 0', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg, #00d4aa, #3b82f6)', color: '#000',
              fontSize: 14, fontWeight: 700, cursor: 'pointer',
            }}>View My Bots</button>

            <button onClick={() => { setDeployedStrategy(null); setBuilderMode('select') }} style={{
              width: '100%', padding: '12px 0', borderRadius: 10,
              border: '1px solid #1a1a1a', background: 'transparent', color: '#e2e8f0',
              fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}>Build Another Strategy</button>

            <button onClick={() => {
              setDeployedStrategy(null)
              setBuilderMode('advanced')
              setShowAnnotations(true)
              setCameFromCoachOrDeploy(true)
            }} style={{
              width: '100%', padding: '12px 0', borderRadius: 10,
              border: '1px solid #1a1a1a', background: 'transparent', color: '#888888',
              fontSize: 13, fontWeight: 500, cursor: 'pointer',
            }}>View Strategy on Canvas (learn how it works)</button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/*  MODE SELECTOR — LANDING PAGE                                 */}
      {/* ============================================================ */}
      {!deployedStrategy && builderMode === 'select' && (
        <BuilderLandingPage
          onSelectMode={(mode) => {
            if (mode === 'quick') { setBuilderMode('quick') }
            else if (mode === 'coach-basic') { setBuilderMode('coach'); setCoachLevel('basic'); setCoachStep(1) }
            else if (mode === 'coach-advanced') { setBuilderMode('coach'); setCoachLevel('advanced'); setCoachStep(1) }
            else if (mode === 'advanced') { setBuilderMode('advanced'); setCoachPanelOpen(true) }
          }}
        />
      )}

      {/* ============================================================ */}
      {/*  QUICK START MODE                                              */}
      {/* ============================================================ */}
      {!deployedStrategy && builderMode === 'quick' && (
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '20px 0' }}>
          <button onClick={() => { if (quickBot) setQuickBot(null); else setBuilderMode('select') }} style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 6,
            border: '1px solid #1a1a1a', background: 'transparent', color: '#888888',
            fontSize: 12, cursor: 'pointer', marginBottom: 20,
          }}>
            {quickBot ? '<- Back to bots' : '<- Back to builder options'}
          </button>

          <h2 style={{ fontSize: 22, fontWeight: 800, color: '#e2e8f0', marginBottom: 4 }}>Quick Start</h2>
          <p style={{ fontSize: 13, color: '#888888', marginBottom: 24 }}>Pick a preset bot and configure it in seconds</p>

          {!quickBot ? (
            /* Bot selection grid */
            <div className="quick-bot-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {presetBots.map(bot => {
                const Icon = bot.icon
                return (
                  <button key={bot.id} onClick={() => setQuickBot(bot.id)} style={{
                    padding: 20, borderRadius: 12, border: `1px solid ${bot.color}30`, background: `${bot.color}08`,
                    cursor: 'pointer', textAlign: 'left', transition: 'border-color 0.2s',
                  }} onMouseEnter={e => e.currentTarget.style.borderColor = bot.color} onMouseLeave={e => e.currentTarget.style.borderColor = `${bot.color}30`}>
                    <div style={{ fontSize: 28, marginBottom: 10, color: bot.color }}><Icon size={28} /></div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>{bot.name}</div>
                    <div style={{ fontSize: 12, color: '#888888' }}>{bot.desc}</div>
                  </button>
                )
              })}
            </div>
          ) : (
            /* Bot config form */
            (() => {
              const bot = presetBots.find(b => b.id === quickBot)!
              const fields = bot.fields as readonly string[]
              const Icon = bot.icon
              return (
                <div style={{ ...card, maxWidth: 540 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
                    <div style={{ color: bot.color }}><Icon size={28} /></div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0' }}>{bot.name}</div>
                      <div style={{ fontSize: 12, color: '#888888' }}>{bot.desc}</div>
                    </div>
                  </div>

                  {/* Chain selector */}
                  {fields.includes('chain') && (
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888888', marginBottom: 6 }}>Chain</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {chainOptions.map(c => (
                          <button key={c} onClick={() => setQuickConfig(p => ({ ...p, chain: c }))}
                            style={{
                              padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                              border: quickConfig.chain === c ? `1px solid ${GREEN}` : '1px solid #1a1a1a',
                              background: quickConfig.chain === c ? `${GREEN}15` : '#0a0a0a',
                              color: quickConfig.chain === c ? GREEN : '#888888',
                              textTransform: 'capitalize',
                            }}>{c}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Token */}
                  {fields.includes('token') && (
                    <div style={{ marginBottom: 16 }}>
                      <QuickField label="Token" value={quickConfig.token} onChange={v => setQuickConfig(p => ({ ...p, token: v }))} placeholder="e.g. PEPE" />
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: -8 }}>
                        {(chainTokenPicks[quickConfig.chain] || []).map(t => (
                          <button key={t} onClick={() => setQuickConfig(p => ({ ...p, token: t }))} style={{
                            padding: '4px 10px', borderRadius: 6, border: '1px solid #1a1a1a', background: quickConfig.token === t ? `${GREEN}15` : '#000',
                            color: quickConfig.token === t ? GREEN : '#888888', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                          }}>{t}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Wallet Address */}
                  {fields.includes('walletAddress') && (
                    <QuickField label="Wallet Address" value={quickConfig.walletAddress} onChange={v => setQuickConfig(p => ({ ...p, walletAddress: v }))} placeholder="0x..." />
                  )}

                  {/* Buy Amount */}
                  {fields.includes('buyAmount') && (
                    <QuickField label="Buy Amount" value={quickConfig.buyAmount} onChange={v => setQuickConfig(p => ({ ...p, buyAmount: v }))} suffix="USD" type="number" />
                  )}

                  {/* Take Profit */}
                  {fields.includes('takeProfit') && (
                    <QuickField label="Take Profit" value={quickConfig.takeProfit} onChange={v => setQuickConfig(p => ({ ...p, takeProfit: v }))} suffix="%" type="number" />
                  )}

                  {/* Stop Loss */}
                  {fields.includes('stopLoss') && (
                    <QuickField label="Stop Loss" value={quickConfig.stopLoss} onChange={v => setQuickConfig(p => ({ ...p, stopLoss: v }))} suffix="%" type="number" />
                  )}

                  {/* DCA fields */}
                  {fields.includes('dcaTrigger') && (
                    <QuickField label="DCA Trigger (price drop)" value={quickConfig.dcaTrigger} onChange={v => setQuickConfig(p => ({ ...p, dcaTrigger: v }))} suffix="%" type="number" />
                  )}
                  {fields.includes('dcaAmount') && (
                    <QuickField label="DCA Amount" value={quickConfig.dcaAmount} onChange={v => setQuickConfig(p => ({ ...p, dcaAmount: v }))} suffix="USD" type="number" />
                  )}
                  {fields.includes('dcaDips') && (
                    <QuickField label="Max DCA Buys" value={quickConfig.dcaDips} onChange={v => setQuickConfig(p => ({ ...p, dcaDips: v }))} type="number" />
                  )}

                  {/* Match Percent */}
                  {fields.includes('matchPercent') && (
                    <QuickField label="Match Percent" value={quickConfig.matchPercent} onChange={v => setQuickConfig(p => ({ ...p, matchPercent: v }))} suffix="%" type="number" />
                  )}

                  {/* Ladder Levels */}
                  {fields.includes('ladderLevels') && (
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888888', marginBottom: 6 }}>Ladder Levels</label>
                      {quickConfig.ladderLevels.map((level, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                          <input value={level.target} onChange={e => {
                            const next = [...quickConfig.ladderLevels]
                            next[i] = { ...next[i], target: e.target.value }
                            setQuickConfig(p => ({ ...p, ladderLevels: next }))
                          }} style={{ width: 60, padding: '8px 10px', borderRadius: 8, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 13, outline: 'none' }} />
                          <span style={{ fontSize: 12, color: '#888888' }}>% profit -&gt;</span>
                          <input value={level.sell} onChange={e => {
                            const next = [...quickConfig.ladderLevels]
                            next[i] = { ...next[i], sell: e.target.value }
                            setQuickConfig(p => ({ ...p, ladderLevels: next }))
                          }} style={{ width: 60, padding: '8px 10px', borderRadius: 8, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 13, outline: 'none' }} />
                          <span style={{ fontSize: 12, color: '#888888' }}>% sell</span>
                          {quickConfig.ladderLevels.length > 1 && (
                            <button onClick={() => {
                              const next = quickConfig.ladderLevels.filter((_, j) => j !== i)
                              setQuickConfig(p => ({ ...p, ladderLevels: next }))
                            }} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #1a1a1a', background: '#0a0a0a', color: '#ef4444', fontSize: 14, cursor: 'pointer' }}>x</button>
                          )}
                        </div>
                      ))}
                      <button onClick={() => setQuickConfig(p => ({ ...p, ladderLevels: [...p.ladderLevels, { target: '', sell: '' }] }))}
                        style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #1a1a1a', background: '#0a0a0a', color: GREEN, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                        + Add Level
                      </button>
                    </div>
                  )}

                  {/* Deploy */}
                  <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                    <button onClick={() => setQuickBot(null)} style={{
                      flex: 1, padding: '12px 0', borderRadius: 8, fontSize: 13, fontWeight: 600,
                      background: 'transparent', border: '1px solid #1a1a1a', color: '#888888', cursor: 'pointer',
                    }}>Back</button>
                    <button onClick={deployQuickBot} style={{
                      flex: 2, padding: '12px 0', borderRadius: 8, fontSize: 13, fontWeight: 700,
                      background: bot.color, color: '#000', border: 'none', cursor: 'pointer',
                    }}>Deploy Bot</button>
                  </div>
                </div>
              )
            })()
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/*  AI COACH MODE                                                 */}
      {/* ============================================================ */}
      {!deployedStrategy && builderMode === 'coach' && (
        <div style={{ maxWidth: 600, margin: '0 auto', padding: '20px 0' }}>
          <button onClick={() => { if (coachStep > 1) setCoachStep(coachStep - 1); else setBuilderMode('select') }} style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 6,
            border: '1px solid #1a1a1a', background: 'transparent', color: '#888888',
            fontSize: 12, cursor: 'pointer', marginBottom: 20,
          }}>
            {coachStep > 1 ? '<- Back' : '<- Back to builder options'}
          </button>

          {/* Progress bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 32 }}>
            {Array.from({ length: COACH_TOTAL_STEPS }, (_, i) => (
              <div key={i} style={{
                flex: 1, height: 4, borderRadius: 2,
                background: i + 1 <= coachStep ? GREEN : '#1a1a1a',
                transition: 'background 0.2s',
              }} />
            ))}
            <span style={{ fontSize: 11, color: '#888888', marginLeft: 8, whiteSpace: 'nowrap' }}>Step {Math.min(coachStep, COACH_TOTAL_STEPS)} of {COACH_TOTAL_STEPS}</span>
          </div>

          {/* Step 1 — Token */}
          {coachStep === 1 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>What token do you want to trade?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Pick a chain and enter the token symbol</p>

              {/* Show loaded token list */}
              {(() => {
                const listData = localStorage.getItem('dexstreet_strategy_list')
                if (!listData) return null
                try {
                  const list = JSON.parse(listData)
                  return (
                    <div style={{
                      padding: 14, borderRadius: 10, marginBottom: 16,
                      background: '#8b5cf610', border: '1px solid #8b5cf630',
                    }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#8b5cf6', marginBottom: 4 }}>
                        Trading on: {list.name}
                      </div>
                      <div style={{ fontSize: 12, color: '#888888' }}>
                        {list.count} tokens {'\u2022'} {(list.chains || []).join(', ') || 'multi-chain'}
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <button onClick={() => {
                          setCoachAnswers(prev => ({ ...prev, token: `list:${list.id}`, strategyListId: list.id, strategyListName: list.name, strategyListTokenCount: list.count || 0, multiToken: true, tokenCount: String(list.count || 1) }))
                          setCoachStep(2)
                        }} style={{
                          padding: '6px 14px', borderRadius: 6, border: 'none',
                          background: '#8b5cf6', color: '#fff', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                        }}>Use This List</button>
                        <button onClick={() => {
                          localStorage.removeItem('dexstreet_strategy_list')
                          setCoachAnswers(p => ({ ...p, strategyListId: null, strategyListName: '', strategyListTokenCount: 0, multiToken: false }))
                          showToast({ type: 'info', message: 'List removed \u2014 enter a single token instead' })
                        }} style={{
                          padding: '6px 14px', borderRadius: 6, border: '1px solid #1a1a1a',
                          background: 'transparent', color: '#888888', fontSize: 11, cursor: 'pointer',
                        }}>Use Single Token Instead</button>
                      </div>
                    </div>
                  )
                } catch { return null }
              })()}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#888888', marginBottom: 6 }}>Chain</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {chainOptions.map(c => (
                    <button key={c} onClick={() => setCoachAnswers(p => ({ ...p, chain: c }))}
                      style={{
                        padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                        border: coachAnswers.chain === c ? `1px solid ${GREEN}` : '1px solid #1a1a1a',
                        background: coachAnswers.chain === c ? `${GREEN}15` : '#0a0a0a',
                        color: coachAnswers.chain === c ? GREEN : '#888888',
                        textTransform: 'capitalize',
                      }}>{c}</button>
                  ))}
                </div>
              </div>
              <QuickField label="Token Symbol" value={coachAnswers.token} onChange={v => setCoachAnswers(p => ({ ...p, token: v }))} placeholder="e.g. PEPE" />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: -8 }}>
                {(chainTokenPicks[coachAnswers.chain] || []).map(t => (
                  <button key={t} onClick={() => setCoachAnswers(p => ({ ...p, token: t }))} style={{
                    padding: '4px 10px', borderRadius: 6, border: '1px solid #1a1a1a', background: coachAnswers.token === t ? `${GREEN}15` : '#000',
                    color: coachAnswers.token === t ? GREEN : '#888888', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  }}>{t}</button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2 — When to buy */}
          {coachStep === 2 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>When should the bot buy?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Choose the primary entry signal</p>

              {/* AI Token Recommendation */}
              {analyzingToken && (
                <div style={{ background: '#00d4aa08', border: '1px solid #00d4aa20', borderRadius: 10, padding: 16, marginBottom: 16, textAlign: 'center' }}>
                  <div style={{ width: 20, height: 20, border: '2px solid #333', borderTopColor: GREEN, borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 8px' }} />
                  <span style={{ fontSize: 12, color: '#888888' }}>Analyzing token...</span>
                </div>
              )}
              {tokenAnalysis && !analyzingToken && (
                <div style={{
                  background: '#00d4aa08', border: '1px solid #00d4aa20', borderRadius: 10,
                  padding: 16, marginBottom: 16,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <BrainIcon />
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#00d4aa' }}>AI Recommendation</span>
                  </div>
                  <p style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.6, margin: '0 0 12px' }}>
                    {tokenAnalysis.recommendation}
                  </p>
                  <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#888888' }}>
                    <span>Volatility: <strong style={{ color: tokenAnalysis.volatility === 'High' ? '#ef4444' : '#00d4aa' }}>{tokenAnalysis.volatility}</strong></span>
                    <span>Trend: <strong style={{ color: tokenAnalysis.trend === 'Bullish' ? '#00d4aa' : tokenAnalysis.trend === 'Bearish' ? '#ef4444' : '#c9a84c' }}>{tokenAnalysis.trend}</strong></span>
                  </div>
                  <button onClick={() => {
                    if (tokenAnalysis.presets) {
                      setCoachAnswers(prev => ({ ...prev, ...tokenAnalysis.presets }))
                      showToast({ type: 'success', message: 'AI recommendation applied!' })
                    }
                  }} style={{
                    marginTop: 12, padding: '8px 16px', borderRadius: 8, border: '1px solid #00d4aa40',
                    background: '#00d4aa10', color: '#00d4aa', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}>
                    Apply AI Recommendation
                  </button>
                </div>
              )}

              <CoachOption label="When smart money buys" desc="Top wallets are buying this token" selected={coachAnswers.buyTrigger === 'smart_money'} onClick={() => setCoachAnswers(p => ({ ...p, buyTrigger: 'smart_money' }))} />
              <CoachOption label="When price dips" desc="Buy the dip at X% drop" selected={coachAnswers.buyTrigger === 'price_dip'} onClick={() => setCoachAnswers(p => ({ ...p, buyTrigger: 'price_dip' }))} />
              <CoachOption label="When volume spikes" desc="Sudden trading activity" selected={coachAnswers.buyTrigger === 'volume_spike'} onClick={() => setCoachAnswers(p => ({ ...p, buyTrigger: 'volume_spike' }))} />
              <CoachOption label="Let AI decide" desc="Uses all signals, picks the best entry" selected={coachAnswers.buyTrigger === 'ai_decides'} onClick={() => setCoachAnswers(p => ({ ...p, buyTrigger: 'ai_decides' }))} />

              {coachLevel === 'advanced' && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #3b82f620', background: '#3b82f605' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 12 }}>Advanced Triggers</div>

                  <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Add multiple triggers (select several):</div>
                  {['smart_money_buy', 'whale_buy', 'volume_spike', 'rsi', 'ema_cross', 'macd', 'breakout', 'support_bounce', 'buy_pressure'].map(sig => {
                    const names: Record<string, string> = { smart_money_buy: 'Smart Money Buy', whale_buy: 'Whale Buy', volume_spike: 'Volume Spike', rsi: 'RSI Oversold', ema_cross: 'EMA Cross', macd: 'MACD Signal', breakout: 'Breakout', support_bounce: 'Support Bounce', buy_pressure: 'Buy Pressure' }
                    const isSelected = coachAnswers.buyTriggers.includes(sig)
                    return (
                      <button key={sig} onClick={() => setCoachAnswers(p => ({
                        ...p,
                        buyTriggers: isSelected ? p.buyTriggers.filter(t => t !== sig) : [...p.buyTriggers, sig]
                      }))} style={{
                        display: 'inline-block', padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                        margin: '0 6px 6px 0', cursor: 'pointer',
                        border: isSelected ? `1px solid ${GREEN}` : '1px solid #1a1a1a',
                        background: isSelected ? `${GREEN}15` : '#0a0a0a',
                        color: isSelected ? GREEN : '#888888',
                      }}>{names[sig] || sig}</button>
                    )
                  })}

                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: '#888888' }}>Combine triggers with:</span>
                    <button onClick={() => setCoachAnswers(p => ({ ...p, triggerLogic: 'AND' }))} style={{
                      padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                      border: coachAnswers.triggerLogic === 'AND' ? `1px solid ${GREEN}` : '1px solid #1a1a1a',
                      background: coachAnswers.triggerLogic === 'AND' ? `${GREEN}15` : '#0a0a0a',
                      color: coachAnswers.triggerLogic === 'AND' ? GREEN : '#888888',
                    }}>AND (all must fire)</button>
                    <button onClick={() => setCoachAnswers(p => ({ ...p, triggerLogic: 'OR' }))} style={{
                      padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                      border: coachAnswers.triggerLogic === 'OR' ? `1px solid ${BLUE}` : '1px solid #1a1a1a',
                      background: coachAnswers.triggerLogic === 'OR' ? `${BLUE}15` : '#0a0a0a',
                      color: coachAnswers.triggerLogic === 'OR' ? BLUE : '#888888',
                    }}>OR (any one fires)</button>
                  </div>

                  {coachAnswers.buyTriggers.includes('rsi') && (
                    <div style={{ marginTop: 12 }}>
                      <QuickField label="RSI Threshold (buy when RSI below)" value={coachAnswers.rsiThreshold} onChange={v => setCoachAnswers(p => ({ ...p, rsiThreshold: v }))} type="number" suffix="" />
                    </div>
                  )}
                  {coachAnswers.buyTriggers.includes('ema_cross') && (
                    <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                      <QuickField label="EMA Fast" value={coachAnswers.emaFast} onChange={v => setCoachAnswers(p => ({ ...p, emaFast: v }))} type="number" />
                      <QuickField label="EMA Slow" value={coachAnswers.emaSlow} onChange={v => setCoachAnswers(p => ({ ...p, emaSlow: v }))} type="number" />
                    </div>
                  )}
                  {coachAnswers.buyTriggers.includes('volume_spike') && (
                    <div style={{ marginTop: 8 }}>
                      <QuickField label="Volume Multiplier (e.g. 3x normal)" value={coachAnswers.volumeMultiple} onChange={v => setCoachAnswers(p => ({ ...p, volumeMultiple: v }))} type="number" suffix="x" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 3 — How much to buy */}
          {coachStep === 3 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>How much should each buy be?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Set your position size</p>
              <CoachOption label="Match the whale" desc="Buy same $ amount as them" selected={coachAnswers.buyAmount === 'match_whale'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: 'match_whale' }))} />
              <CoachOption label="Half the whale" desc="Buy 50% of what they bought" selected={coachAnswers.buyAmount === 'half_whale'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: 'half_whale' }))} />
              <CoachOption label="Fixed $100" selected={coachAnswers.buyAmount === '100'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: '100' }))} />
              <CoachOption label="Fixed $500" selected={coachAnswers.buyAmount === '500'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: '500' }))} />
              <CoachOption label="Fixed $1,000" selected={coachAnswers.buyAmount === '1000'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: '1000' }))} />
              <CoachOption label="5% of my wallet" selected={coachAnswers.buyAmount === 'percent_5'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: 'percent_5' }))} />
              <CoachOption label="Scale with confidence" desc="More signals = bigger position" selected={coachAnswers.buyAmount === 'scale_confidence'} onClick={() => setCoachAnswers(p => ({ ...p, buyAmount: 'scale_confidence' }))} />

              {coachLevel === 'advanced' && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #3b82f620', background: '#3b82f605' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 12 }}>Advanced Buy Options</div>

                  <div style={{ fontSize: 12, color: '#888888', marginBottom: 8 }}>Order type:</div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                    {[{id:'market',label:'Market Buy'},{id:'limit',label:'Limit Buy'},{id:'scale_in',label:'Scale In'}].map(t => (
                      <button key={t.id} onClick={() => setCoachAnswers(p => ({ ...p, buyType: t.id }))} style={{
                        padding: '6px 14px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                        border: coachAnswers.buyType === t.id ? `1px solid ${GREEN}` : '1px solid #1a1a1a',
                        background: coachAnswers.buyType === t.id ? `${GREEN}15` : '#0a0a0a',
                        color: coachAnswers.buyType === t.id ? GREEN : '#888888',
                      }}>{t.label}</button>
                    ))}
                  </div>

                  {coachAnswers.buyType === 'limit' && (
                    <QuickField label="Limit Price ($)" value={coachAnswers.limitPrice} onChange={v => setCoachAnswers(p => ({ ...p, limitPrice: v }))} type="number" placeholder="Target buy price" />
                  )}
                  {coachAnswers.buyType === 'scale_in' && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <QuickField label="Scale intervals" value={coachAnswers.scaleIntervals} onChange={v => setCoachAnswers(p => ({ ...p, scaleIntervals: v }))} type="number" />
                      <QuickField label="% per interval" value={coachAnswers.scalePercent} onChange={v => setCoachAnswers(p => ({ ...p, scalePercent: v }))} type="number" suffix="%" />
                    </div>
                  )}

                  <QuickField label="Max trade size ($)" value={coachAnswers.maxTradeSize} onChange={v => setCoachAnswers(p => ({ ...p, maxTradeSize: v }))} type="number" suffix="$" />
                </div>
              )}
            </div>
          )}

          {/* Step 4 — When to sell */}
          {coachStep === 4 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>When do you take profit?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Set your profit target</p>
              <CoachOption label="Scalp: +0.5%" desc="Ultra-fast micro scalp" selected={coachAnswers.sellStrategy === 'scalp_05'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'scalp_05' }))} />
              <CoachOption label="Scalp: +1%" desc="Quick scalp" selected={coachAnswers.sellStrategy === 'scalp_1'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'scalp_1' }))} />
              <CoachOption label="Scalp: +2%" desc="Short-term scalp" selected={coachAnswers.sellStrategy === 'scalp_2'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'scalp_2' }))} />
              <CoachOption label="Quick scalp: +10%" desc="Fast in and out" selected={coachAnswers.sellStrategy === 'quick_10'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'quick_10' }))} />
              <CoachOption label="Moderate: +25%" desc="Solid gain" selected={coachAnswers.sellStrategy === 'moderate_25'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'moderate_25' }))} />
              <CoachOption label="Moon bag: +50%/+100%" desc="Let it ride" selected={coachAnswers.sellStrategy === 'moon_bag'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'moon_bag' }))} />
              <CoachOption label="Ladder out" desc="Sell portions at multiple levels" selected={coachAnswers.sellStrategy === 'ladder'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'ladder' }))} />
              <CoachOption label="Trailing stop" desc="Ride momentum, auto-sell on reversal" selected={coachAnswers.sellStrategy === 'trailing'} onClick={() => setCoachAnswers(p => ({ ...p, sellStrategy: 'trailing' }))} />

              {coachLevel === 'advanced' && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #3b82f620', background: '#3b82f605' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 12 }}>Advanced Sell — Profit Ladder</div>
                  <div style={{ fontSize: 11, color: '#888888', marginBottom: 10 }}>Set multiple take-profit levels:</div>
                  {coachAnswers.sellLadder.map((level, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: 11, color: '#666', width: 20 }}>L{i+1}</span>
                      <input type="number" value={level.target} onChange={e => {
                        const newLadder = [...coachAnswers.sellLadder]
                        newLadder[i] = { ...newLadder[i], target: e.target.value }
                        setCoachAnswers(p => ({ ...p, sellLadder: newLadder }))
                      }} placeholder="Profit %" style={{ width: 70, padding: '6px 8px', borderRadius: 6, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 12, outline: 'none' }} />
                      <span style={{ fontSize: 11, color: '#666' }}>% profit →</span>
                      <input type="number" value={level.sell} onChange={e => {
                        const newLadder = [...coachAnswers.sellLadder]
                        newLadder[i] = { ...newLadder[i], sell: e.target.value }
                        setCoachAnswers(p => ({ ...p, sellLadder: newLadder }))
                      }} placeholder="Sell %" style={{ width: 70, padding: '6px 8px', borderRadius: 6, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 12, outline: 'none' }} />
                      <span style={{ fontSize: 11, color: '#666' }}>% sell</span>
                      {coachAnswers.sellLadder.length > 1 && (
                        <button onClick={() => setCoachAnswers(p => ({ ...p, sellLadder: p.sellLadder.filter((_, j) => j !== i) }))} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 14 }}>×</button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => setCoachAnswers(p => ({ ...p, sellLadder: [...p.sellLadder, { target: '', sell: '' }] }))} style={{
                    fontSize: 11, color: GREEN, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, padding: '4px 0',
                  }}>+ Add Level</button>

                  <div style={{ marginTop: 12 }}>
                    <QuickField label="Trailing Stop %" value={coachAnswers.trailingStopPct} onChange={v => setCoachAnswers(p => ({ ...p, trailingStopPct: v }))} type="number" suffix="%" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 5 — How much to sell */}
          {coachStep === 5 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>How much do you sell at profit target?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Choose your exit size</p>
              <CoachOption label="Sell everything" desc="All out at target" selected={coachAnswers.sellAmount === 'all'} onClick={() => setCoachAnswers(p => ({ ...p, sellAmount: 'all' }))} />
              <CoachOption label="Sell half, keep riding" desc="50% at target, trailing stop on rest" selected={coachAnswers.sellAmount === 'half_hold'} onClick={() => setCoachAnswers(p => ({ ...p, sellAmount: 'half_hold' }))} />
              <CoachOption label="Ladder: 25% -> 25% -> 50%" desc="Sell portions at 3 levels" selected={coachAnswers.sellAmount === 'ladder_25_25_50'} onClick={() => setCoachAnswers(p => ({ ...p, sellAmount: 'ladder_25_25_50' }))} />
              <CoachOption label="Let AI decide" desc="Sell when momentum fades" selected={coachAnswers.sellAmount === 'ai_decides'} onClick={() => setCoachAnswers(p => ({ ...p, sellAmount: 'ai_decides' }))} />

              {coachLevel === 'advanced' && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #3b82f620', background: '#3b82f605' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 12 }}>Advanced Position Sizing</div>
                  <QuickField label="Stop Loss %" value={coachAnswers.stopLossPct} onChange={v => setCoachAnswers(p => ({ ...p, stopLossPct: v }))} type="number" suffix="%" />
                  <QuickField label="Max open positions" value={coachAnswers.maxPositions} onChange={v => setCoachAnswers(p => ({ ...p, maxPositions: v }))} type="number" />
                  <QuickField label="Max daily trades" value={coachAnswers.maxDailyTrades} onChange={v => setCoachAnswers(p => ({ ...p, maxDailyTrades: v }))} type="number" />
                </div>
              )}
            </div>
          )}

          {/* Step 6 — Risk */}
          {coachStep === 6 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>What if it goes wrong?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Set your risk management</p>
              <CoachOption label="Stop loss at -10%" selected={coachAnswers.riskStrategy === 'stop_10'} onClick={() => setCoachAnswers(p => ({ ...p, riskStrategy: 'stop_10' }))} />
              <CoachOption label="Stop loss at -15%" selected={coachAnswers.riskStrategy === 'stop_15'} onClick={() => setCoachAnswers(p => ({ ...p, riskStrategy: 'stop_15' }))} />
              <CoachOption label="DCA down" desc="Buy more if it dips (max 3x)" selected={coachAnswers.riskStrategy === 'dca_down'} onClick={() => setCoachAnswers(p => ({ ...p, riskStrategy: 'dca_down' }))} />
              <CoachOption label="Emergency exit" desc="Auto-sell if rug detected" selected={coachAnswers.riskStrategy === 'rug_exit'} onClick={() => setCoachAnswers(p => ({ ...p, riskStrategy: 'rug_exit' }))} />
              <CoachOption label="All of the above" desc="Stop loss + DCA + rug exit" selected={coachAnswers.riskStrategy === 'all'} onClick={() => setCoachAnswers(p => ({ ...p, riskStrategy: 'all' }))} />

              {coachLevel === 'advanced' && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #3b82f620', background: '#3b82f605' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 12 }}>Advanced Risk Controls</div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <button onClick={() => setCoachAnswers(p => ({ ...p, dcaEnabled: !p.dcaEnabled }))} style={{
                      width: 36, height: 20, borderRadius: 10, border: 'none', cursor: 'pointer', position: 'relative' as const,
                      background: coachAnswers.dcaEnabled ? GREEN : '#1a1a1a',
                    }}><div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute' as const, top: 2, left: coachAnswers.dcaEnabled ? 18 : 2, transition: 'left 0.2s' }} /></button>
                    <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>DCA on dips</span>
                  </div>
                  {coachAnswers.dcaEnabled && (
                    <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' as const }}>
                      <QuickField label="Dip trigger %" value={coachAnswers.dcaTrigger} onChange={v => setCoachAnswers(p => ({ ...p, dcaTrigger: v }))} type="number" suffix="%" />
                      <QuickField label="DCA amount %" value={coachAnswers.dcaAmount} onChange={v => setCoachAnswers(p => ({ ...p, dcaAmount: v }))} type="number" suffix="%" />
                      <QuickField label="Max DCAs" value={coachAnswers.dcaMax} onChange={v => setCoachAnswers(p => ({ ...p, dcaMax: v }))} type="number" />
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <button onClick={() => setCoachAnswers(p => ({ ...p, rebuyEnabled: !p.rebuyEnabled }))} style={{
                      width: 36, height: 20, borderRadius: 10, border: 'none', cursor: 'pointer', position: 'relative' as const,
                      background: coachAnswers.rebuyEnabled ? GREEN : '#1a1a1a',
                    }}><div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute' as const, top: 2, left: coachAnswers.rebuyEnabled ? 18 : 2, transition: 'left 0.2s' }} /></button>
                    <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>Rebuy after sell</span>
                  </div>
                  {coachAnswers.rebuyEnabled && (
                    <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' as const }}>
                      <QuickField label="Dip %" value={coachAnswers.rebuyDip} onChange={v => setCoachAnswers(p => ({ ...p, rebuyDip: v }))} type="number" suffix="%" />
                      <QuickField label="Rebuy %" value={coachAnswers.rebuyPercent} onChange={v => setCoachAnswers(p => ({ ...p, rebuyPercent: v }))} type="number" suffix="%" />
                      <QuickField label="Max rebuys" value={coachAnswers.rebuyMax} onChange={v => setCoachAnswers(p => ({ ...p, rebuyMax: v }))} type="number" />
                      <QuickField label="Cooldown (min)" value={coachAnswers.rebuyCooldown} onChange={v => setCoachAnswers(p => ({ ...p, rebuyCooldown: v }))} type="number" />
                    </div>
                  )}

                  <div style={{ marginTop: 12, marginBottom: 12, borderTop: '1px solid #1a1a1a', paddingTop: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 10 }}>Scalper Controls</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
                      <QuickField label="Max trades/token/day" value={coachAnswers.maxTradesPerTokenPerDay} onChange={v => setCoachAnswers(p => ({ ...p, maxTradesPerTokenPerDay: v }))} type="number" placeholder="e.g. 20" />
                      <QuickField label="Cooldown between trades (sec)" value={coachAnswers.cooldownBetweenTrades} onChange={v => setCoachAnswers(p => ({ ...p, cooldownBetweenTrades: v }))} type="number" placeholder="e.g. 30" />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button onClick={() => setCoachAnswers(p => ({ ...p, emergencyExitEnabled: !p.emergencyExitEnabled }))} style={{
                      width: 36, height: 20, borderRadius: 10, border: 'none', cursor: 'pointer', position: 'relative' as const,
                      background: coachAnswers.emergencyExitEnabled ? '#ef4444' : '#1a1a1a',
                    }}><div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute' as const, top: 2, left: coachAnswers.emergencyExitEnabled ? 18 : 2, transition: 'left 0.2s' }} /></button>
                    <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>Emergency exit on rug detection</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 7 — Loop */}
          {coachStep === 7 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>Should the bot keep trading after selling?</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Set looping behavior</p>
              <CoachOption label="Yes — sell, wait, rebuy, repeat" selected={coachAnswers.loopEnabled === true} onClick={() => setCoachAnswers(p => ({ ...p, loopEnabled: true }))} />
              <CoachOption label="No — one-time trade, then stop" selected={coachAnswers.loopEnabled === false} onClick={() => setCoachAnswers(p => ({ ...p, loopEnabled: false }))} />
              {coachAnswers.loopEnabled && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #1a1a1a', background: '#0a0a0a' }}>
                  <QuickField label="Max Loops" value={coachAnswers.maxLoops} onChange={v => setCoachAnswers(p => ({ ...p, maxLoops: v }))} type="number" />
                  <QuickField label="Max Daily Loss" value={coachAnswers.maxDailyLoss} onChange={v => setCoachAnswers(p => ({ ...p, maxDailyLoss: v }))} suffix="USD" type="number" />
                </div>
              )}

              {coachLevel === 'advanced' && coachAnswers.loopEnabled && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 10, border: '1px solid #3b82f620', background: '#3b82f605' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: BLUE, marginBottom: 12 }}>Advanced Loop Settings</div>
                  <QuickField label="Max loops" value={coachAnswers.maxLoops} onChange={v => setCoachAnswers(p => ({ ...p, maxLoops: v }))} type="number" />
                  <QuickField label="Max daily loss ($)" value={coachAnswers.maxDailyLoss} onChange={v => setCoachAnswers(p => ({ ...p, maxDailyLoss: v }))} type="number" suffix="$" />
                  <div style={{ fontSize: 11, color: '#888888', marginTop: 8 }}>Loop exits when: max loops reached, daily loss hit, or rug detected (if emergency exit enabled)</div>

                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button onClick={() => setCoachAnswers(p => ({ ...p, multiToken: !p.multiToken }))} style={{
                      width: 36, height: 20, borderRadius: 10, border: 'none', cursor: 'pointer', position: 'relative' as const,
                      background: coachAnswers.multiToken ? PURPLE : '#1a1a1a',
                    }}><div style={{ width: 16, height: 16, borderRadius: '50%', background: '#fff', position: 'absolute' as const, top: 2, left: coachAnswers.multiToken ? 18 : 2, transition: 'left 0.2s' }} /></button>
                    <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 600 }}>Apply to multiple tokens</span>
                  </div>
                  {coachAnswers.multiToken && (
                    <div style={{ marginTop: 8 }}>
                      {coachAnswers.strategyListId ? (
                        <div style={{ background: '#8b5cf610', border: '1px solid #8b5cf630', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: '#8b5cf6' }}>Using list: {coachAnswers.strategyListName} ({coachAnswers.strategyListTokenCount} tokens)</div>
                          <div style={{ fontSize: 11, color: '#888888', marginTop: 2 }}>Strategy will run across all tokens in your list</div>
                        </div>
                      ) : (
                        <QuickField label="Number of tokens" value={coachAnswers.tokenCount} onChange={v => setCoachAnswers(p => ({ ...p, tokenCount: v }))} type="number" />
                      )}
                      <div style={{ fontSize: 11, color: '#888888' }}>Each token maintains its own position, P&L, and DCA count</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Step 8 — Review */}
          {coachStep === 8 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>Your Strategy</h2>
              <p style={{ fontSize: 13, color: '#888888', marginBottom: 20 }}>Review and deploy your AI-built strategy</p>

              <div style={{ ...card, marginBottom: 20 }}>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                    <span style={{ fontSize: 13, color: '#888888' }}>Token</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{coachAnswers.token || 'Any'} ({coachAnswers.chain})</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                    <span style={{ fontSize: 13, color: '#888888' }}>Buy</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{coachSummary.amount} {coachSummary.trigger}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                    <span style={{ fontSize: 13, color: '#888888' }}>Sell</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{coachSummary.sell}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                    <span style={{ fontSize: 13, color: '#888888' }}>Risk</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{coachSummary.risk}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                    <span style={{ fontSize: 13, color: '#888888' }}>Loop</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{coachAnswers.loopEnabled ? `Yes, up to ${coachAnswers.maxLoops}x, max $${coachAnswers.maxDailyLoss}/day loss` : 'No, one-time'}</span>
                  </div>
                </div>
              </div>

              {/* Backtest Preview */}
              <div style={{
                background: '#0a0a0a', border: '1px solid #1a1a1a', borderRadius: 12,
                padding: 20, marginBottom: 20,
              }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', marginBottom: 12 }}>
                  30-Day Backtest Preview
                </div>

                {coachBacktestLoading ? (
                  <div style={{ textAlign: 'center', padding: 20, color: '#888888' }}>
                    <div style={{ width: 24, height: 24, border: '2px solid #333', borderTopColor: GREEN, borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 8px' }} />
                    Running backtest...
                  </div>
                ) : coachBacktest ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
                      <div>
                        <div style={{ fontSize: 11, color: '#888888' }}>Return</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: coachBacktest.roi.includes('-') ? '#ef4444' : '#00d4aa' }}>{coachBacktest.roi}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: '#888888' }}>Win Rate</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0' }}>{coachBacktest.winRate}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: '#888888' }}>Trades</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0' }}>{coachBacktest.trades}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: '#888888' }}>Max Drawdown</div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: '#ef4444' }}>{coachBacktest.maxDrawdown}</div>
                      </div>
                    </div>

                    {coachBacktest.chartData.length > 0 && (
                      <div style={{ height: 80, background: '#00000050', borderRadius: 8, padding: '8px 4px', overflow: 'hidden' }}>
                        <svg width="100%" height="100%" viewBox={`0 0 ${coachBacktest.chartData.length} 100`} preserveAspectRatio="none">
                          <polyline
                            fill="none"
                            stroke="#00d4aa"
                            strokeWidth="1.5"
                            points={coachBacktest.chartData.map((v, i) => {
                              const min = Math.min(...coachBacktest!.chartData)
                              const max = Math.max(...coachBacktest!.chartData)
                              const range = max - min || 1
                              const y = 100 - ((v - min) / range) * 90 - 5
                              return `${i},${y}`
                            }).join(' ')}
                          />
                        </svg>
                      </div>
                    )}

                    <div style={{ fontSize: 11, color: '#666666', marginTop: 8, textAlign: 'center' }}>
                      Based on last 30 days of historical data. Past performance does not guarantee future results.
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', color: '#666666', fontSize: 13 }}>
                    Backtest data unavailable for this token
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button onClick={() => setCoachStep(1)} style={{
                  padding: '12px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  background: 'transparent', border: '1px solid #1a1a1a', color: '#888888', cursor: 'pointer',
                }}>Edit</button>
                <button onClick={deployCoachStrategy} style={{
                  flex: 1, padding: '12px 0', borderRadius: 8, fontSize: 13, fontWeight: 700,
                  background: GREEN, color: '#000', border: 'none', cursor: 'pointer',
                }}>Deploy Bot</button>
                <button onClick={openCoachInCanvas} style={{
                  padding: '12px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  background: 'transparent', border: `1px solid ${GREEN}`, color: GREEN, cursor: 'pointer',
                }}>Open in Canvas</button>
              </div>
            </div>
          )}

          {/* Navigation buttons (steps 1-7) */}
          {coachStep <= COACH_TOTAL_STEPS && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32 }}>
              <button onClick={() => { if (coachStep > 1) setCoachStep(coachStep - 1); else setBuilderMode('select') }} style={{
                padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                background: 'transparent', border: '1px solid #1a1a1a', color: '#888888', cursor: 'pointer',
              }}>Back</button>
              <button onClick={() => setCoachStep(coachStep + 1)} style={{
                padding: '10px 28px', borderRadius: 8, fontSize: 13, fontWeight: 700,
                background: GREEN, color: '#000', border: 'none', cursor: 'pointer',
              }}>Next</button>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/*  ADVANCED BUILDER (existing canvas)                            */}
      {/* ============================================================ */}
      {!deployedStrategy && builderMode === 'advanced' && (<div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', margin: '-20px', background: '#000000' }}>
      {/* ---- HEADER (40px, minimal) ---- */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '8px 16px', borderBottom: '1px solid #1a1a1a', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => { setCameFromCoachOrDeploy(false); setBuilderMode('select') }}
            style={{ background: 'none', border: 'none', color: '#666666', fontSize: 12, cursor: 'pointer' }}>
            &larr; Back
          </button>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>AI Strategy Builder</span>
          {currentStrategyId && (
            <span style={{ fontSize: 11, color: '#666666' }}>
              {strategyName} {hasUnsavedChanges ? '\u2022 Unsaved' : lastSavedAt ? '\u2022 Saved' : ''}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {/* Load Strategy */}
          <div style={{ position: 'relative' }}>
            <button onClick={() => setLoadMenuOpen(!loadMenuOpen)}
              style={{
                padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                border: '1px solid #1a1a1a', background: 'transparent', color: '#e2e8f0',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
              Load &#x25BE;
            </button>
            {loadMenuOpen && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 300 }} onClick={() => setLoadMenuOpen(false)} />
                <div style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: 6, width: 280,
                  borderRadius: 10, background: '#0a0a0a', border: '1px solid #1a1a1a',
                  padding: 8, zIndex: 301, boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
                  maxHeight: 300, overflowY: 'auto',
                }}>
                  {savedStrategies.length === 0 ? (
                    <div style={{ padding: 16, textAlign: 'center', color: '#666666', fontSize: 12 }}>
                      No saved strategies yet
                    </div>
                  ) : (
                    savedStrategies.map((s: any) => (
                      <button key={s.id} onClick={() => handleLoadStrategy(s.id)}
                        style={{
                          width: '100%', textAlign: 'left', padding: '10px 12px', borderRadius: 8,
                          border: 'none', background: currentStrategyId === s.id ? `${GREEN}10` : 'transparent',
                          cursor: 'pointer', marginBottom: 2, fontFamily: 'inherit',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#1a1a1a'}
                        onMouseLeave={e => e.currentTarget.style.background = currentStrategyId === s.id ? `${GREEN}10` : 'transparent'}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{s.name}</div>
                          <div style={{ fontSize: 10, color: '#666666', marginTop: 2 }}>
                            {s.chain || 'ethereum'} {'\u2022'} {s.status || 'draft'} {'\u2022'} {s.created_at ? new Date(s.created_at).toLocaleDateString() : ''}
                          </div>
                        </div>
                        {currentStrategyId === s.id && (
                          <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: `${GREEN}20`, color: GREEN }}>ACTIVE</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
          <button onClick={handleClearBoard} style={{
            padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600,
            border: clearConfirm ? '1px solid #ef4444' : '1px solid #1a1a1a',
            background: 'transparent', color: clearConfirm ? '#ef4444' : '#888888', cursor: 'pointer',
          }}>{clearConfirm ? 'Confirm Clear' : 'Clear'}</button>
          <button
            onClick={() => {
              if (!showCodeView) setCodeText(nodesToCode(nodes, edges))
              setShowCodeView(!showCodeView)
              if (showJSONPanel) setShowJSONPanel(false)
            }}
            style={{
              padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
              border: `1px solid ${showCodeView ? GOLD : '#1a1a1a'}`, background: showCodeView ? `${GOLD}20` : 'transparent',
              color: showCodeView ? GOLD : '#888888',
            }}>
            {showCodeView ? 'Visual' : 'Code'}
          </button>
          <button onClick={() => handleSaveStrategy(false)} disabled={saving} style={{
            padding: '5px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600,
            border: '1px solid #1a1a1a', background: 'transparent', color: '#e2e8f0', cursor: 'pointer',
          }}>{saving ? 'Saving...' : 'Save'}</button>
          <button onClick={() => setDeployModalOpen(true)} style={{
            padding: '5px 14px', borderRadius: 6, fontSize: 11, fontWeight: 700,
            border: 'none', background: '#ffffff', color: '#000000', cursor: 'pointer',
          }}>Deploy Bot</button>
        </div>
      </div>

      {/* ---- LOGIC SUMMARY ROW ---- */}
      {nodes.length > 0 && (() => {
        const sumConditions = nodes.filter(n => n.type === 'conditionNode')
        const sumOperators = nodes.filter(n => n.type === 'operatorNode')
        const sumActions = nodes.filter(n =>
          n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode' || n.type === 'profitLadderNode'
        )
        const sumPositions = nodes.filter(n =>
          n.type === 'takeProfitNode' || n.type === 'stopLossNode' || n.type === 'monitorNode' ||
          n.type === 'riskControlNode'
        )
        const opType = sumOperators.length > 0 ? ((sumOperators[0].data?.label as string) || 'AND') : 'AND'
        return (
          <div style={{
            padding: '6px 16px', borderBottom: '1px solid #1a1a1a',
            fontSize: 12, fontFamily: 'monospace', color: '#888888',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            background: '#050505', flexShrink: 0,
          }}>
            <span style={{ color: GREEN }}>IF </span>
            {sumConditions.map((c, i) => (
              <span key={c.id}>
                {i > 0 && <span style={{ color: BLUE }}> {opType} </span>}
                <span style={{ color: '#e2e8f0' }}>{(c.data?.label as string) || (c.data?.signalId as string)}</span>
              </span>
            ))}
            {sumActions.length > 0 && (
              <>
                <span style={{ color: GREEN }}> {'\u2192'} THEN </span>
                {sumActions.map((a, i) => (
                  <span key={a.id}>
                    {i > 0 && <span style={{ color: '#888888' }}> {'\u2192'} </span>}
                    <span style={{ color: '#e2e8f0' }}>{(a.data?.label as string) || (a.data?.actionType as string)}</span>
                  </span>
                ))}
              </>
            )}
            {sumPositions.length > 0 && (
              <>
                <span style={{ color: GOLD }}> {'\u2192'} </span>
                {sumPositions.map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && <span style={{ color: '#888888' }}>, </span>}
                    <span style={{ color: GOLD }}>{(p.data?.label as string)}</span>
                  </span>
                ))}
              </>
            )}
          </div>
        )
      })()}

      {/* ---- LOGIC & CONTROL ROW ---- */}
      <div style={{
        display: 'flex', gap: 4, padding: '6px 16px',
        borderBottom: '1px solid #1a1a1a', background: '#050505',
        flexWrap: 'wrap', alignItems: 'center', flexShrink: 0,
      }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: '#555555', letterSpacing: '1px', textTransform: 'uppercase', marginRight: 8 }}>Logic</span>
        {logicSignals.map(item => {
          const isPulsing = pulsingItemId === item.id
          return (
            <button key={item.id}
              onClick={() => handleClickToAdd(item)}
              className={`palette-item-clickable${isPulsing ? ' palette-pulse' : ''}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '4px 10px', borderRadius: 4, border: '1px solid #1a1a1a',
                background: '#0a0a0a', cursor: 'pointer', fontSize: 10, fontWeight: 600,
                color: '#e2e8f0', transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#00d4aa40'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#1a1a1a'}
            >
              <span style={{ opacity: 0.5, display: 'flex' }}>{item.icon}</span>
              {item.name}
            </button>
          )
        })}
      </div>

      {/* ---- PROMPT CONFIG PANEL ---- */}
      {promptConfigOpen && (
        <div style={{
          padding: '12px 16px', borderBottom: '1px solid #1a1a1a',
          background: '#0a0a0a', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#e2e8f0' }}>Configure Your Strategy</span>
            <button onClick={() => setPromptConfigOpen(false)} style={{
              background: 'none', border: 'none', color: '#666666', cursor: 'pointer', fontSize: 16,
            }}>×</button>
          </div>

          {/* Token mode selector */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <button onClick={() => setPromptConfig(p => ({ ...p, mode: 'single' }))} style={{
              padding: '5px 14px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
              border: promptConfig.mode === 'single' ? '1px solid #00d4aa' : '1px solid #1a1a1a',
              background: promptConfig.mode === 'single' ? '#00d4aa15' : 'transparent',
              color: promptConfig.mode === 'single' ? '#00d4aa' : '#888888',
            }}>Single Token</button>
            <button onClick={() => setPromptConfig(p => ({ ...p, mode: 'multi' }))} style={{
              padding: '5px 14px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
              border: promptConfig.mode === 'multi' ? '1px solid #3b82f6' : '1px solid #1a1a1a',
              background: promptConfig.mode === 'multi' ? '#3b82f615' : 'transparent',
              color: promptConfig.mode === 'multi' ? '#3b82f6' : '#888888',
            }}>Multiple Tokens</button>
            <button onClick={() => setPromptConfig(p => ({ ...p, mode: 'list' }))} style={{
              padding: '5px 14px', borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: 'pointer',
              border: promptConfig.mode === 'list' ? '1px solid #8b5cf6' : '1px solid #1a1a1a',
              background: promptConfig.mode === 'list' ? '#8b5cf615' : 'transparent',
              color: promptConfig.mode === 'list' ? '#8b5cf6' : '#888888',
            }}>From Token List</button>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {/* Chain */}
            <div>
              <label style={{ fontSize: 10, color: '#666666', display: 'block', marginBottom: 4 }}>Chain</label>
              <div style={{ display: 'flex', gap: 3 }}>
                {['ethereum', 'solana', 'base', 'bsc'].map(ch => (
                  <button key={ch} onClick={() => setPromptConfig(p => ({ ...p, chain: ch }))} style={{
                    padding: '4px 8px', borderRadius: 4, fontSize: 9, fontWeight: 600, cursor: 'pointer',
                    border: promptConfig.chain === ch ? '1px solid #00d4aa' : '1px solid #1a1a1a',
                    background: promptConfig.chain === ch ? '#00d4aa15' : 'transparent',
                    color: promptConfig.chain === ch ? '#00d4aa' : '#888888',
                    textTransform: 'capitalize' as const,
                  }}>{ch.slice(0,3)}</button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div>
              <label style={{ fontSize: 10, color: '#666666', display: 'block', marginBottom: 4 }}>Amount per trade</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ color: '#666', fontSize: 12 }}>$</span>
                <input type="number" value={promptConfig.amount} onChange={e => setPromptConfig(p => ({ ...p, amount: e.target.value }))}
                  style={{ width: 80, padding: '5px 8px', borderRadius: 4, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 12, outline: 'none' }}
                />
              </div>
            </div>

            {/* Single token mode */}
            {promptConfig.mode === 'single' && (
              <div style={{ flex: 1, minWidth: 150 }}>
                <label style={{ fontSize: 10, color: '#666666', display: 'block', marginBottom: 4 }}>Token (symbol or address)</label>
                <input value={promptConfig.token} onChange={e => setPromptConfig(p => ({ ...p, token: e.target.value }))}
                  placeholder="PEPE, BONK, or 0x..."
                  style={{ width: '100%', padding: '5px 8px', borderRadius: 4, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 12, outline: 'none', boxSizing: 'border-box' as const }}
                />
              </div>
            )}

            {/* Multi token mode */}
            {promptConfig.mode === 'multi' && (
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ fontSize: 10, color: '#666666', display: 'block', marginBottom: 4 }}>
                  Tokens ({promptConfig.tokens.filter(t => t.trim()).length} added)
                </label>
                <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 4 }}>
                  {promptConfig.tokens.map((tk, i) => (
                    <div key={i} style={{ display: 'flex', gap: 4 }}>
                      <input value={tk} onChange={e => {
                        const newTokens = [...promptConfig.tokens]
                        newTokens[i] = e.target.value
                        setPromptConfig(p => ({ ...p, tokens: newTokens }))
                      }}
                        placeholder={`Token ${i + 1}`}
                        style={{ flex: 1, padding: '4px 8px', borderRadius: 4, border: '1px solid #1a1a1a', background: '#000', color: '#e2e8f0', fontSize: 11, outline: 'none' }}
                      />
                      {promptConfig.tokens.length > 1 && (
                        <button onClick={() => setPromptConfig(p => ({ ...p, tokens: p.tokens.filter((_, j) => j !== i) }))}
                          style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 14, padding: '0 4px' }}>×</button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => setPromptConfig(p => ({ ...p, tokens: [...p.tokens, ''] }))}
                    style={{ background: 'none', border: 'none', color: '#00d4aa', cursor: 'pointer', fontSize: 11, fontWeight: 600, textAlign: 'left' as const, padding: '2px 0' }}>
                    + Add Token
                  </button>
                </div>
              </div>
            )}

            {/* Token list mode */}
            {promptConfig.mode === 'list' && (
              <div style={{ flex: 1, minWidth: 200 }}>
                <label style={{ fontSize: 10, color: '#666666', display: 'block', marginBottom: 4 }}>Select a saved list</label>
                {savedTokenLists.length === 0 ? (
                  <a href="/token-lists" style={{ fontSize: 11, color: '#8b5cf6', textDecoration: 'none' }}>
                    No lists yet &mdash; Create one &rarr;
                  </a>
                ) : (
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {savedTokenLists.map((list: any) => (
                      <button key={list.id} onClick={() => setPromptConfig(p => ({
                        ...p, listId: list.id, listName: list.name, listCount: list.item_count || 0,
                      }))} style={{
                        padding: '4px 10px', borderRadius: 4, fontSize: 10, fontWeight: 600, cursor: 'pointer',
                        border: promptConfig.listId === list.id ? '1px solid #8b5cf6' : '1px solid #1a1a1a',
                        background: promptConfig.listId === list.id ? '#8b5cf615' : 'transparent',
                        color: promptConfig.listId === list.id ? '#8b5cf6' : '#888888',
                      }}>
                        {list.name} ({list.item_count || 0})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Apply button */}
            <button onClick={() => {
              setSelectedChain(promptConfig.chain)
              if (promptConfig.token) setStrategyName(prev => prev || `${promptConfig.token} Strategy`)
              setPromptConfigOpen(false)
              showToast({ type: 'success', message: 'Strategy configured!' })
            }} style={{
              padding: '6px 18px', borderRadius: 6, border: 'none',
              background: '#ffffff', color: '#000000', fontSize: 11, fontWeight: 700, cursor: 'pointer',
              alignSelf: 'flex-end' as const,
            }}>Apply</button>
          </div>
        </div>
      )}

      {/* ---- 3-COLUMN WORKSPACE ---- */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: coachPanelOpen ? '220px 1fr 260px' : '220px 1fr',
        flex: 1,
        overflow: 'hidden',
      }}>
        {/* LEFT: Palette */}
        <div style={{
          borderRight: '1px solid #1a1a1a', background: '#050505',
          overflowY: 'auto', padding: '12px',
        }}>
          {/* Import Token List */}
          <div style={{ marginBottom: 12 }}>
            <button onClick={() => setImportListOpen(!importListOpen)} style={{
              width: '100%', padding: '8px 10px', borderRadius: 6,
              border: '1px solid #1a1a1a', background: '#0a0a0a',
              color: '#e2e8f0', fontSize: 11, fontWeight: 600, cursor: 'pointer',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span>{loadedList ? `${loadedList.name} (${loadedList.count})` : 'Import Token List'}</span>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d={importListOpen ? 'M2 6l3-3 3 3' : 'M2 4l3 3 3-3'} />
              </svg>
            </button>

            {importListOpen && (
              <div style={{ marginTop: 4, background: '#050505', border: '1px solid #1a1a1a', borderRadius: 6, padding: 8, maxHeight: 200, overflowY: 'auto' }}>
                {savedTokenLists.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#666666', textAlign: 'center', padding: 12 }}>
                    No token lists yet. <a href="/token-lists" style={{ color: '#00d4aa', textDecoration: 'none' }}>Create one &rarr;</a>
                  </div>
                ) : (
                  savedTokenLists.map((list: any) => (
                    <button key={list.id} onClick={() => {
                      setLoadedList({ id: list.id, name: list.name, count: list.item_count || 0 })
                      setImportListOpen(false)
                      showToast({ type: 'success', message: `Loaded: ${list.name} (${list.item_count || 0} tokens)` })
                    }} style={{
                      width: '100%', textAlign: 'left' as const, padding: '8px 10px', borderRadius: 4,
                      border: 'none', background: loadedList?.id === list.id ? '#00d4aa10' : 'transparent',
                      cursor: 'pointer', marginBottom: 2, fontSize: 11, color: '#e2e8f0', fontFamily: 'inherit',
                    }}
                      onMouseEnter={e => e.currentTarget.style.background = '#1a1a1a'}
                      onMouseLeave={e => e.currentTarget.style.background = loadedList?.id === list.id ? '#00d4aa10' : 'transparent'}
                    >
                      <div style={{ fontWeight: 600 }}>{list.name}</div>
                      <div style={{ fontSize: 10, color: '#666666', marginTop: 1 }}>{list.item_count || 0} tokens {'\u2022'} {(list.chains || []).join(', ') || 'multi-chain'}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Chain selector - compact */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#555555', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6 }}>Chain</div>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['ethereum', 'solana', 'base', 'bsc'] as const).map(ch => (
                <button key={ch} onClick={() => setSelectedChain(ch)} style={{
                  flex: 1, padding: '4px 0', borderRadius: 4, fontSize: 9, fontWeight: 600, cursor: 'pointer',
                  border: selectedChain === ch ? '1px solid #00d4aa' : '1px solid #1a1a1a',
                  background: selectedChain === ch ? '#00d4aa15' : 'transparent',
                  color: selectedChain === ch ? '#00d4aa' : '#888888',
                  textTransform: 'capitalize',
                }}>{ch.slice(0,3)}</button>
              ))}
            </div>
            {/* Solana token quick-picks */}
            {selectedChain === 'solana' && (
              <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                {solanaTokens.map(t => (
                  <button
                    key={t.symbol}
                    onClick={() => {
                      setPromptText(prev => prev ? `${prev} \u2014 token: ${t.symbol}` : `Focus on ${t.symbol}`)
                      showToast({ type: 'info', message: `${t.symbol} selected (${t.address.slice(0, 8)}...)` })
                    }}
                    style={{
                      flex: 1, padding: '3px 0', borderRadius: 4, fontSize: 8, fontWeight: 600, cursor: 'pointer',
                      border: `1px solid ${SOL_PURPLE}40`, background: `${SOL_PURPLE}10`, color: SOL_PURPLE,
                    }}
                  >{t.symbol}</button>
                ))}
              </div>
            )}
          </div>

          {/* AI Prompt - compact */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#555555', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 6 }}>AI Prompt</div>
            <textarea value={promptText} onChange={e => setPromptText(e.target.value)}
              placeholder="Buy when whale buys, sell 50% at +20%..."
              rows={2}
              style={{
                width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #1a1a1a',
                background: '#0a0a0a', color: '#e2e8f0', fontSize: 11, outline: 'none',
                resize: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
              }}
            />
            <button onClick={handlePromptSubmit} disabled={!promptText.trim() || promptLoading} style={{
              width: '100%', padding: '5px 0', borderRadius: 4, border: 'none', marginTop: 4,
              background: promptText.trim() ? '#ffffff' : '#1a1a1a',
              color: promptText.trim() ? '#000' : '#666', fontSize: 10, fontWeight: 600, cursor: 'pointer',
            }}>{promptLoading ? 'Generating...' : 'Generate'}</button>
          </div>

          {/* Signal categories - collapsible palette (skip Logic & Control — it's in the top row) */}
          {toolbarCategories.filter(cat => cat.label !== 'Logic & Control').map(cat => (
            <div key={cat.id} style={{ marginBottom: 8 }}>
              <div style={{
                fontSize: 10, fontWeight: 700, color: '#555555', letterSpacing: '1px',
                textTransform: 'uppercase', marginBottom: 4, padding: '4px 0',
                borderBottom: '1px solid #1a1a1a',
              }}>{cat.label}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {cat.items.map((item: SignalDef) => (
                  <button key={item.id}
                    draggable
                    onClick={() => handleClickToAdd(item)}
                    onDragStart={(e: DragEvent) => {
                      e.dataTransfer.setData('application/signal-id', item.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    className={`palette-item-clickable${pulsingItemId === item.id ? ' palette-pulse' : ''}`}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '6px 8px', borderRadius: 4, border: 'none',
                      background: 'transparent', cursor: 'pointer',
                      color: '#e2e8f0', fontSize: 11, textAlign: 'left',
                      width: '100%', fontFamily: 'inherit',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#1a1a1a')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <span style={{ opacity: 0.5, display: 'flex', flexShrink: 0 }}>{item.icon}</span>
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* CENTER: Canvas */}
        <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

          {/* Canvas or Code View */}
          {showCodeView ? (
            <textarea
              value={codeText}
              onChange={e => handleCodeChange(e.target.value)}
              style={{
                flex: 1, background: '#000000', border: 'none',
                padding: 16, fontSize: 13, color: '#e2e8f0', fontFamily: 'monospace',
                resize: 'none', outline: 'none', lineHeight: 1.7,
              }}
            />
          ) : (
            <div
              ref={reactFlowWrapper}
              style={{ flex: 1, position: 'relative' }}
              onDragOver={onDragOver}
              onDrop={onDrop}
            >
              {/* Zone labels */}
              {[
                { label: 'IF', left: 14 },
                { label: 'LOGIC', left: 134 },
                { label: 'THEN', left: 254 },
                { label: 'MANAGE', left: 374 },
              ].map(z => (
                <div key={z.label} style={{
                  position: 'absolute', top: 8, left: z.left, fontSize: 9, fontWeight: 700,
                  color: '#333333', letterSpacing: '1px', textTransform: 'uppercase' as const,
                  zIndex: 5, pointerEvents: 'none' as const,
                }}>{z.label}</div>
              ))}
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={onNodeClick}
                nodeTypes={nodeTypes}
                fitView
                style={{ background: '#050505' }}
                defaultEdgeOptions={{ type: 'smoothstep', animated: false }}
              >
                <Background color="#1a1a1a" gap={20} />
                <Controls
                  style={{ background: '#0a0a0a', borderColor: '#1a1a1a' }}
                />
              </ReactFlow>

              {/* Educational canvas annotations */}
              {showAnnotations && (
                <>
                  {nodes.some(n => n.type === 'conditionNode') && (
                    <div style={{
                      position: 'absolute', left: 10, top: 10, zIndex: 10, pointerEvents: 'auto',
                      background: '#00d4aa10', border: '1px solid #00d4aa30', borderRadius: 10,
                      padding: '10px 14px', maxWidth: 220, fontSize: 12, color: '#00d4aa', lineHeight: 1.5,
                    }}>
                      <strong>Buy Conditions</strong>
                      <div style={{ color: '#888888', marginTop: 4 }}>
                        These are your entry signals. ALL conditions must be true before the bot buys.
                      </div>
                    </div>
                  )}

                  {nodes.some(n => n.type === 'operatorNode') && (
                    <div style={{
                      position: 'absolute', left: 260, top: 10, zIndex: 10, pointerEvents: 'auto',
                      background: '#3b82f610', border: '1px solid #3b82f630', borderRadius: 10,
                      padding: '10px 14px', maxWidth: 200, fontSize: 12, color: '#3b82f6', lineHeight: 1.5,
                    }}>
                      <strong>Logic Gate</strong>
                      <div style={{ color: '#888888', marginTop: 4 }}>
                        AND = all conditions must be true. OR = any one condition triggers.
                      </div>
                    </div>
                  )}

                  {nodes.some(n => n.type === 'actionNode') && (
                    <div style={{
                      position: 'absolute', right: 250, top: 10, zIndex: 10, pointerEvents: 'auto',
                      background: '#8b5cf610', border: '1px solid #8b5cf630', borderRadius: 10,
                      padding: '10px 14px', maxWidth: 200, fontSize: 12, color: '#8b5cf6', lineHeight: 1.5,
                    }}>
                      <strong>Actions</strong>
                      <div style={{ color: '#888888', marginTop: 4 }}>
                        What the bot does when conditions are met. Buy, sell, or manage your position.
                      </div>
                    </div>
                  )}

                  {nodes.some(n => ['stopLossNode', 'takeProfitNode', 'riskControlNode'].includes(n.type || '')) && (
                    <div style={{
                      position: 'absolute', right: 10, top: 10, zIndex: 10, pointerEvents: 'auto',
                      background: '#ef444410', border: '1px solid #ef444430', borderRadius: 10,
                      padding: '10px 14px', maxWidth: 200, fontSize: 12, color: '#ef4444', lineHeight: 1.5,
                    }}>
                      <strong>Risk Management</strong>
                      <div style={{ color: '#888888', marginTop: 4 }}>
                        Protects your capital. Stop loss exits if price drops. Take profit locks in gains.
                      </div>
                    </div>
                  )}

                  {nodes.some(n => n.type === 'loopBackNode') && (
                    <div style={{
                      position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: 10, zIndex: 10,
                      background: '#c9a84c10', border: '1px solid #c9a84c30', borderRadius: 10,
                      padding: '10px 14px', maxWidth: 280, fontSize: 12, color: '#c9a84c', lineHeight: 1.5,
                      textAlign: 'center',
                    }}>
                      <strong>Loop</strong>
                      <div style={{ color: '#888888', marginTop: 4 }}>
                        After selling, the bot waits for a new entry signal and buys again. This repeats until max loops or daily loss limit is hit.
                      </div>
                    </div>
                  )}

                  <button onClick={() => setShowAnnotations(false)} style={{
                    position: 'absolute', right: 10, bottom: 10, zIndex: 15,
                    padding: '6px 14px', borderRadius: 6, border: '1px solid #1a1a1a',
                    background: '#0a0a0a', color: '#888888', fontSize: 11, cursor: 'pointer',
                  }}>Hide Annotations</button>
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Coach Panel (conditional) */}
        {coachPanelOpen && (
          <div style={{
            background: '#050505', borderLeft: '1px solid #1a1a1a',
            padding: 16, overflowY: 'auto',
            display: 'flex', flexDirection: 'column',
          }}>
            {/* Coach header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: GREEN }}>AI Coach</div>
              <button onClick={() => setCoachPanelOpen(false)} style={{
                padding: '2px 8px', borderRadius: 4, border: '1px solid #1a1a1a',
                background: 'transparent', color: '#666666', fontSize: 10, cursor: 'pointer',
              }}>Hide</button>
            </div>

            {/* Progress dots */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
              {[1,2,3,4,5,6,7].map(s => (
                <div key={s} style={{
                  flex: 1, height: 3, borderRadius: 2,
                  background: s <= coachCtx.step ? GREEN : '#1a1a1a',
                  transition: 'background 0.3s',
                }} />
              ))}
            </div>

            {/* Step title */}
            <div style={{ fontSize: 11, color: '#666666', marginBottom: 4 }}>Step {coachCtx.step} of 7</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>{coachCtx.title}</div>
            <div style={{ fontSize: 13, color: '#888888', lineHeight: 1.6, marginBottom: 16 }}>{coachCtx.message}</div>

            {/* Suggestion buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {coachCtx.suggestions.map((s, i) => (
                <button key={i} onClick={() => handleCoachSuggestion(s.actionId)} style={{
                  textAlign: 'left' as const, padding: '12px 14px', borderRadius: 10,
                  border: '1px solid #1a1a1a', background: '#0a0a0a',
                  cursor: 'pointer', transition: 'border-color 0.15s',
                  fontFamily: 'inherit',
                }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = '#00d4aa40'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = '#1a1a1a'}
                >
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{s.label}</div>
                  {s.desc && <div style={{ fontSize: 11, color: '#666666', marginTop: 2 }}>{s.desc}</div>}
                </button>
              ))}
            </div>

            {/* Bottom: current canvas summary */}
            <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid #1a1a1a' }}>
              <div style={{ fontSize: 11, color: '#666666', marginBottom: 4 }}>On canvas:</div>
              <div style={{ fontSize: 12, color: '#888888' }}>
                {nodes.filter(n => n.type === 'conditionNode').length} conditions {'\u2022'}{' '}
                {nodes.filter(n => n.type === 'actionNode' || n.type === 'dcaNode').length} actions {'\u2022'}{' '}
                {nodes.filter(n => ['stopLossNode','takeProfitNode','riskControlNode'].includes(n.type || '')).length} risk
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Settings Panel (Right Drawer) */}
      {settingsOpen && selectedNode && (
        <div
          className="settings-drawer"
          style={{
            position: 'fixed',
            right: 0, top: 0, bottom: 0,
            width: 320,
            background: '#0a0a0a',
            borderLeft: '1px solid #1a1a1a',
            padding: 20,
            overflowY: 'auto',
            zIndex: 200,
            boxShadow: '-4px 0 20px rgba(0,0,0,0.5)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#e2e8f0' }}>
              {selectedNode.data?.label as string || 'Node Settings'}
            </h3>
            <button
              onClick={() => setSettingsOpen(false)}
              style={{
                background: 'none', border: 'none', color: '#666666', fontSize: 20,
                cursor: 'pointer', padding: '4px 8px', lineHeight: 1,
              }}
            >x</button>
          </div>

          <div style={{
            fontSize: 11, color: '#888888', marginBottom: 16,
            padding: '6px 10px', background: '#000000', borderRadius: 6, border: '1px solid #1a1a1a',
          }}>
            Type: {selectedNode.type?.replace('Node', '') || 'unknown'}
          </div>

          {renderNodeSettings(selectedNode)}

          <button
            onClick={() => setSettingsOpen(false)}
            style={{
              width: '100%', padding: 12, background: GREEN, color: '#000',
              borderRadius: 8, fontWeight: 700, border: 'none', cursor: 'pointer', marginTop: 20,
              fontSize: 14,
            }}
          >
            Done
          </button>

          <button
            onClick={deleteSelectedNode}
            style={{
              width: '100%', padding: 10, background: 'transparent', color: RED,
              borderRadius: 8, fontWeight: 600, border: `1px solid ${RED}40`, cursor: 'pointer', marginTop: 10,
              fontSize: 13,
            }}
          >
            Remove Block
          </button>
        </div>
      )}

      {/* Floating "Show AI Coach" button when coach is hidden */}
      {!coachPanelOpen && (
        <button onClick={() => setCoachPanelOpen(true)} style={{
          position: 'fixed', right: 20, bottom: 20,
          padding: '8px 16px', borderRadius: 8, border: '1px solid #00d4aa30',
          background: '#00d4aa10', color: GREEN, fontSize: 12, fontWeight: 600,
          cursor: 'pointer', zIndex: 100,
        }}>
          Show AI Coach
        </button>
      )}

      {/* Deploy Bot Modal */}
      {deployModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999,
        }} onClick={() => setDeployModalOpen(false)}>
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#0a0a0a', border: '1px solid #1a1a1a', borderRadius: 16,
              padding: 28, width: 440, maxWidth: '90vw',
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Deploy Bot</div>
            <div style={{ fontSize: 13, color: '#666666', marginBottom: 16 }}>
              Strategy: <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{strategyName}</span>
            </div>
            <div style={{
              padding: 14, borderRadius: 10, marginBottom: 16,
              background: selectedChain === 'solana' ? `${SOL_PURPLE}10` : `${GREEN}10`,
              border: `1px solid ${selectedChain === 'solana' ? SOL_PURPLE : GREEN}30`,
            }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: selectedChain === 'solana' ? SOL_PURPLE : GREEN, marginBottom: 6, textTransform: 'uppercase' }}>
                {selectedChain.charAt(0).toUpperCase() + selectedChain.slice(1)} Chain
              </div>
              {selectedChain === 'solana' ? (
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6 }}>
                  This strategy runs on <span style={{ color: SOL_PURPLE, fontWeight: 600 }}>Solana</span> — connect <span style={{ color: SOL_PURPLE, fontWeight: 600 }}>Phantom wallet</span> to execute trades.
                  Jupiter aggregator will be used for optimal swap routing.
                </div>
              ) : (
                <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6 }}>
                  This strategy runs on <span style={{ color: GREEN, fontWeight: 600 }}>{selectedChain.charAt(0).toUpperCase() + selectedChain.slice(1)}</span> — connect <span style={{ color: GREEN, fontWeight: 600 }}>MetaMask</span> to execute trades.
                </div>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16, fontSize: 12 }}>
              <div style={{ padding: 10, background: '#111', borderRadius: 8, border: '1px solid #1a1a1a' }}>
                <div style={{ color: '#666666', marginBottom: 2 }}>Max Trade</div>
                <div style={{ fontWeight: 700 }}>${maxTradeSize}</div>
              </div>
              <div style={{ padding: 10, background: '#111', borderRadius: 8, border: '1px solid #1a1a1a' }}>
                <div style={{ color: '#666666', marginBottom: 2 }}>Stop Loss</div>
                <div style={{ fontWeight: 700 }}>{stopLoss}%</div>
              </div>
              <div style={{ padding: 10, background: '#111', borderRadius: 8, border: '1px solid #1a1a1a' }}>
                <div style={{ color: '#666666', marginBottom: 2 }}>Daily Cap</div>
                <div style={{ fontWeight: 700 }}>${dailyCap}</div>
              </div>
              <div style={{ padding: 10, background: '#111', borderRadius: 8, border: '1px solid #1a1a1a' }}>
                <div style={{ color: '#666666', marginBottom: 2 }}>Mode</div>
                <div style={{ fontWeight: 700, color: paperTrade ? GOLD : GREEN }}>{paperTrade ? 'Paper' : 'Live'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setDeployModalOpen(false)}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  background: 'transparent', border: '1px solid #1a1a1a', color: '#666666', cursor: 'pointer',
                }}
              >Cancel</button>
              <button
                onClick={() => {
                  setDeployModalOpen(false)
                  handleSaveStrategy()
                  showToast({ type: 'success', message: `Bot deployed on ${selectedChain.charAt(0).toUpperCase() + selectedChain.slice(1)}!` })

                  // Build summary from canvas nodes
                  const condNodes = nodes.filter(n => n.type === 'conditionNode')
                  const actionNodes = nodes.filter(n => n.type === 'actionNode' || n.type === 'dcaNode' || n.type === 'rebuyDipNode')
                  const riskNodes = nodes.filter(n => n.type === 'stopLossNode' || n.type === 'takeProfitNode' || n.type === 'riskControlNode')
                  const loopNodes = nodes.filter(n => n.type === 'loopBackNode')
                  const advSummaryLines: string[] = []
                  if (condNodes.length > 0) advSummaryLines.push(`Conditions: ${condNodes.map(n => n.data?.label || n.data?.signalId || 'signal').join(', ')}`)
                  if (actionNodes.length > 0) advSummaryLines.push(`Actions: ${actionNodes.map(n => n.data?.label || n.data?.signalId || 'action').join(', ')}`)
                  if (riskNodes.length > 0) advSummaryLines.push(`Risk: ${riskNodes.map(n => n.data?.label || n.data?.signalId || 'risk').join(', ')}`)
                  if (loopNodes.length > 0) advSummaryLines.push(`Loop: enabled`)
                  setDeployedStrategy({
                    name: strategyName || 'Custom Strategy',
                    chain: selectedChain,
                    summary: advSummaryLines.join('\n') || 'Custom strategy deployed',
                  })
                }}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 8, fontSize: 13, fontWeight: 700,
                  background: selectedChain === 'solana' ? SOL_PURPLE : GREEN,
                  color: '#000', border: 'none', cursor: 'pointer',
                }}
              >Confirm Deploy</button>
            </div>
          </div>
        </div>
      )}
      </div>)}
    </div>
  )
}
