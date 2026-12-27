import { NextRequest, NextResponse } from 'next/server'

export interface ExternalStudyResource {
  id: string
  title: string
  url: string
  source: 'StackOverflow' | 'GitHub' | 'Dev.to' | 'HackerNews'
  metric: string
  tags: string[]
  summary: string
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 4500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const jobRole = (body.jobRole || 'Software Engineer').toString().trim()
    const company = (body.company || '').toString().trim()
    const focusAreas: string[] = Array.isArray(body.customFocusAreas) ? body.customFocusAreas : []

    const primaryTopic = focusAreas[0] || jobRole
    const searchQuery = `${jobRole} ${primaryTopic} interview`.trim()
    const companyQuery = company ? `${company} ${jobRole} interview` : searchQuery

    const [soRes, ghRes, devtoRes, hnRes] = await Promise.allSettled([
      // 1. StackOverflow Top Voted Questions
      fetchWithTimeout(
        `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&q=${encodeURIComponent(primaryTopic)}&accepted=True&pagesize=5&site=stackoverflow`
      ),
      // 2. GitHub Curated Interview Question Banks
      fetchWithTimeout(
        `https://api.github.com/search/repositories?q=${encodeURIComponent(`${jobRole} interview questions`)}&sort=stars&order=desc&per_page=5`,
        { headers: { Accept: 'application/vnd.github+json' } }
      ),
      // 3. Dev.to Interview Guides
      fetchWithTimeout(
        `https://dev.to/api/articles?tag=interview&per_page=5`
      ),
      // 4. HackerNews Real Interview Discussions
      fetchWithTimeout(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(companyQuery)}&tags=story&hitsPerPage=5`
      ),
    ])

    const resources: ExternalStudyResource[] = []
    const liveWebQuestions: string[] = []

    // Parse StackOverflow
    if (soRes.status === 'fulfilled' && soRes.value.ok) {
      const json = await soRes.value.json().catch(() => ({}))
      const items = Array.isArray(json.items) ? json.items : []
      for (const item of items.slice(0, 4)) {
        const cleanTitle = String(item.title || '')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&amp;/g, '&')
        if (cleanTitle) {
          liveWebQuestions.push(
            `[Live StackOverflow Technical Deep-Dive] ${cleanTitle} — Explain the root cause, optimal solution, and production trade-offs.`
          )
          resources.push({
            id: `so-${item.question_id}`,
            title: cleanTitle,
            url: item.link,
            source: 'StackOverflow',
            metric: `${item.score || 0} votes · ${item.answer_count || 0} answers`,
            tags: Array.isArray(item.tags) ? item.tags.slice(0, 3) : [],
            summary: 'High-voted accepted engineering Q&A from StackOverflow.',
          })
        }
      }
    }

    // Parse GitHub
    if (ghRes.status === 'fulfilled' && ghRes.value.ok) {
      const json = await ghRes.value.json().catch(() => ({}))
      const items = Array.isArray(json.items) ? json.items : []
      for (const repo of items.slice(0, 4)) {
        resources.push({
          id: `gh-${repo.id}`,
          title: repo.full_name,
          url: repo.html_url,
          source: 'GitHub',
          metric: `★ ${(repo.stargazers_count || 0).toLocaleString()}`,
          tags: Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : [repo.language].filter(Boolean),
          summary: repo.description || 'Open-source curated interview preparation repository.',
        })
      }
    }

    // Parse Dev.to
    if (devtoRes.status === 'fulfilled' && devtoRes.value.ok) {
      const items = await devtoRes.value.json().catch(() => [])
      if (Array.isArray(items)) {
        for (const art of items.slice(0, 4)) {
          resources.push({
            id: `devto-${art.id}`,
            title: art.title,
            url: art.url,
            source: 'Dev.to',
            metric: `${art.positive_reactions_count || 0} reactions · ${art.reading_time_minutes || 4}m read`,
            tags: Array.isArray(art.tag_list) ? art.tag_list.slice(0, 3) : [],
            summary: art.description || 'Community engineering interview guide on Dev.to.',
          })
        }
      }
    }

    // Parse HackerNews
    if (hnRes.status === 'fulfilled' && hnRes.value.ok) {
      const json = await hnRes.value.json().catch(() => ({}))
      const hits = Array.isArray(json.hits) ? json.hits : []
      for (const hit of hits.slice(0, 4)) {
        if (!hit.title) continue
        resources.push({
          id: `hn-${hit.objectID}`,
          title: hit.title,
          url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
          source: 'HackerNews',
          metric: `${hit.points || 0} pts · ${hit.num_comments || 0} comments`,
          tags: [company || jobRole, 'Discussion'].filter(Boolean),
          summary: 'Real engineering interview discussion from HackerNews.',
        })
      }
    }

    return NextResponse.json({
      success: true,
      query: companyQuery,
      totalFetched: resources.length,
      liveWebQuestions,
      resources,
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch external interview resources.' },
      { status: 500 }
    )
  }
}
