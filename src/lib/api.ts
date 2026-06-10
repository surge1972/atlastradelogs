const AI_BASE = '/api/ai'

export async function askCopilot(message: string, userId = 'demo'): Promise<{ response: string; confidence: number; domains: string[] }> {
  const res = await fetch(`${AI_BASE}/copilot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, user_id: userId }),
  })
  return res.json()
}

export async function getSystemStatus(): Promise<{
  uptime_seconds: number
  services: Record<string, string>
  external_apis: Record<string, string>
  request_stats: { total_requests: number; avg_response_ms: number }
  active_bots: number
}> {
  const res = await fetch(`${AI_BASE}/system/status`)
  return res.json()
}

export async function getApprenticeStatus(): Promise<{
  status: string
  total_simulations: number
  tokens_analyzed: number
  historical_candles: number
  avg_strategy_score: number
  best_strategy: { token: string; score: number; pnl_pct: number }
}> {
  const res = await fetch(`${AI_BASE}/apprentice/status`)
  return res.json()
}

export async function getTopStrategies(): Promise<Array<{
  token: string
  strategy: Record<string, unknown>
  pnl_pct: number
}>> {
  const res = await fetch(`${AI_BASE}/apprentice/top-strategies`)
  return res.json()
}

export async function getLibraryCategories(): Promise<Array<{ category: string; count: number }>> {
  const res = await fetch(`${AI_BASE}/library/categories`)
  return res.json()
}

export async function generateStrategy(prompt: string, riskLevel = 'balanced'): Promise<unknown> {
  const res = await fetch(`${AI_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, risk_level: riskLevel }),
  })
  return res.json()
}

export async function getCoachTopic(topic: string): Promise<unknown> {
  const res = await fetch(`${AI_BASE}/coach/learn/${topic}`)
  return res.json()
}

export async function getJournalInsights(userId: string): Promise<unknown> {
  const res = await fetch(`${AI_BASE}/journal/${userId}/insights`)
  return res.json()
}
