import { NextRequest, NextResponse } from 'next/server'
import * as cheerio from 'cheerio'
import { DsaTopicId } from '@/lib/coding-profile/types'

function mapTagToTopic(tag: string): DsaTopicId | null {
  const t = tag.toLowerCase()
  if (t.includes('dynamic programming') || t === 'dp' || t.includes('memoization')) return 'dynamic-programming'
  if (t.includes('graph') || t.includes('shortest path') || t.includes('topological') || t.includes('union find') || t.includes('dfs') || t.includes('bfs')) return 'graphs'
  if (t.includes('tree') || t.includes('trie') || t.includes('bst')) return 'trees-tries'
  if (t.includes('binary search')) return 'binary-search'
  if (t.includes('two pointers') || t.includes('sliding window')) return 'two-pointers'
  if (t.includes('stack') || t.includes('queue') || t.includes('linked list') || t.includes('heap')) return 'stacks-linked-lists'
  if (t.includes('greedy') || t.includes('interval') || t.includes('sorting')) return 'greedy-intervals'
  if (t.includes('backtrack') || t.includes('recursion') || t.includes('bitmask')) return 'backtracking'
  if (t.includes('design') || t.includes('concurrency') || t.includes('database')) return 'system-design'
  if (t.includes('array') || t.includes('hash') || t.includes('string') || t.includes('prefix')) return 'arrays-hashing'
  return null
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const rawLc = (body.leetcodeHandle || '').trim()
    const rawCf = (body.codeforcesHandle || '').trim()
    const rawCc = (body.codechefHandle || '').trim()

    const primaryHandle = rawLc || rawCf || rawCc
    if (!primaryHandle) {
      return NextResponse.json(
        { error: 'Provide at least a LeetCode, Codeforces, or CodeChef username to sync.' },
        { status: 400 }
      )
    }

    // If only one handle is provided, auto-try that same handle across all 3 platforms
    const leetcodeHandle = rawLc || primaryHandle
    const codeforcesHandle = rawCf || primaryHandle
    const codechefHandle = rawCc || primaryHandle

    let easySolved = 0
    let mediumSolved = 0
    let hardSolved = 0
    let contestRating = 0
    const topicSolved: Partial<Record<DsaTopicId, number>> = {}
    const syncedSources: string[] = []
    const warnings: string[] = []

    // 1. LeetCode Public GraphQL Sync
    if (leetcodeHandle) {
      try {
        const query = `
          query userProfile($username: String!) {
            matchedUser(username: $username) {
              submitStatsGlobal {
                acSubmissionNum { difficulty count }
              }
              tagProblemCounts {
                advanced { tagName problemsSolved }
                intermediate { tagName problemsSolved }
                fundamental { tagName problemsSolved }
              }
            }
            userContestRanking(username: $username) {
              rating
            }
          }
        `
        const lcRes = await fetch('https://leetcode.com/graphql', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Referer: 'https://leetcode.com',
          },
          body: JSON.stringify({ query, variables: { username: leetcodeHandle } }),
        })

        if (lcRes.ok) {
          const lcJson = await lcRes.json()
          const matched = lcJson?.data?.matchedUser
          if (matched) {
            const nums = matched.submitStatsGlobal?.acSubmissionNum || []
            for (const row of nums) {
              if (row.difficulty === 'Easy') easySolved += row.count || 0
              if (row.difficulty === 'Medium') mediumSolved += row.count || 0
              if (row.difficulty === 'Hard') hardSolved += row.count || 0
            }
            const rating = lcJson?.data?.userContestRanking?.rating
            if (typeof rating === 'number' && rating > contestRating) {
              contestRating = Math.round(rating)
            }

            const allTags = [
              ...(matched.tagProblemCounts?.fundamental || []),
              ...(matched.tagProblemCounts?.intermediate || []),
              ...(matched.tagProblemCounts?.advanced || []),
            ]
            for (const item of allTags) {
              const mapped = mapTagToTopic(item.tagName || '')
              if (mapped) {
                topicSolved[mapped] = Math.max(topicSolved[mapped] || 0, item.problemsSolved || 0)
              }
            }
            syncedSources.push(`LeetCode (@${leetcodeHandle})`)
          } else {
            warnings.push(`LeetCode user "${leetcodeHandle}" not found.`)
          }
        } else {
          warnings.push('LeetCode API temporarily unavailable.')
        }
      } catch {
        warnings.push('Could not reach LeetCode API.')
      }
    }

    // 2. Codeforces Public REST API Sync
    if (codeforcesHandle) {
      try {
        const [infoRes, statusRes] = await Promise.all([
          fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(codeforcesHandle)}`),
          fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(codeforcesHandle)}&from=1&count=400`),
        ])

        if (infoRes.ok) {
          const infoJson = await infoRes.json()
          if (infoJson.status === 'OK' && infoJson.result?.[0]) {
            const cfRating = infoJson.result[0].rating || infoJson.result[0].maxRating || 0
            if (cfRating > contestRating) contestRating = cfRating
            syncedSources.push(`Codeforces (@${codeforcesHandle})`)
          } else {
            warnings.push(`Codeforces handle "${codeforcesHandle}" not found.`)
          }
        }

        if (statusRes.ok) {
          const statusJson = await statusRes.json()
          if (statusJson.status === 'OK' && Array.isArray(statusJson.result)) {
            const solvedIds = new Set<string>()
            for (const sub of statusJson.result) {
              if (sub.verdict !== 'OK' || !sub.problem) continue
              const pid = `${sub.problem.contestId || ''}-${sub.problem.index || sub.problem.name}`
              if (solvedIds.has(pid)) continue
              solvedIds.add(pid)

              const pRating = sub.problem.rating || 1000
              if (pRating <= 1100) easySolved += 1
              else if (pRating <= 1600) mediumSolved += 1
              else hardSolved += 1

              const tags: string[] = sub.problem.tags || []
              for (const tag of tags) {
                const mapped = mapTagToTopic(tag)
                if (mapped) {
                  topicSolved[mapped] = (topicSolved[mapped] || 0) + 1
                }
              }
            }
          }
        }
      } catch {
        warnings.push('Could not reach Codeforces API.')
      }
    }

    // 3. CodeChef Public Profile Sync
    if (codechefHandle) {
      try {
        const ccRes = await fetch(`https://www.codechef.com/users/${encodeURIComponent(codechefHandle)}`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          },
        })
        if (ccRes.ok) {
          const html = await ccRes.text()
          const $ = cheerio.load(html)
          const ratingText = $('.rating-number').first().text().trim()
          const ccRating = parseInt(ratingText, 10)
          const bodyText = $('body').text().replace(/\s+/g, ' ')
          const solvedMatch = bodyText.match(/Total\s+Problems\s+Solved\s*[:\-]?\s*(\d+)/i)
          const ccSolved = solvedMatch ? parseInt(solvedMatch[1], 10) : 0

          if (!isNaN(ccRating) || ccSolved > 0) {
            if (!isNaN(ccRating) && ccRating > contestRating) {
              contestRating = ccRating
            }
            if (ccSolved > 0) {
              // Distribute CodeChef solved count proportionally into Easy/Medium/Hard
              const e = Math.round(ccSolved * 0.45)
              const m = Math.round(ccSolved * 0.4)
              const h = Math.max(0, ccSolved - e - m)
              easySolved += e
              mediumSolved += m
              hardSolved += h
            }
            syncedSources.push(`CodeChef (@${codechefHandle})`)
          } else {
            warnings.push(`CodeChef user "${codechefHandle}" not found.`)
          }
        } else {
          warnings.push(`CodeChef user "${codechefHandle}" not found.`)
        }
      } catch {
        warnings.push('Could not reach CodeChef.')
      }
    }

    if (syncedSources.length === 0) {
      return NextResponse.json(
        { error: warnings.join(' ') || 'Unable to sync profiles. You can still enter stats manually.' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      syncedSources,
      warnings,
      data: {
        easySolved,
        mediumSolved,
        hardSolved,
        contestRating,
        topicSolved,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Unexpected error syncing coding profile.' },
      { status: 500 }
    )
  }
}
