import { NextRequest, NextResponse } from 'next/server'

interface GitHubDeployBody {
  token: string
  repoName: string
  description?: string
  isPrivate?: boolean
  enablePages?: boolean
  html: string
  readme: string
  vercelJson: string
}

async function upsertGitHubFile(
  owner: string,
  repo: string,
  path: string,
  content: string,
  message: string,
  headers: Record<string, string>
) {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`

  // Check if file already exists to get its SHA for updates
  let existingSha: string | undefined
  const checkRes = await fetch(url, { headers })
  if (checkRes.ok) {
    const existing = await checkRes.json()
    existingSha = existing.sha
  }

  const encoded = Buffer.from(content, 'utf-8').toString('base64')
  const putRes = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message,
      content: encoded,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  })

  if (!putRes.ok) {
    const err = await putRes.json().catch(() => ({}))
    throw new Error(err.message || `Failed to push ${path} to GitHub`)
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GitHubDeployBody
    const token = body.token?.trim()
    const rawRepoName = body.repoName?.trim() || 'my-ai-portfolio'
    const repoName = rawRepoName
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'my-ai-portfolio'

    if (!token) {
      return NextResponse.json(
        { error: 'GitHub Personal Access Token is required.' },
        { status: 400 }
      )
    }

    if (!body.html) {
      return NextResponse.json(
        { error: 'Generated portfolio HTML is missing.' },
        { status: 400 }
      )
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'AetherCV-AI-Portfolio-Builder',
      'X-GitHub-Api-Version': '2022-11-28',
    }

    // 1. Verify authenticated user
    const userRes = await fetch('https://api.github.com/user', { headers })
    if (!userRes.ok) {
      const ghErr = await userRes.json().catch(() => ({}))
      const reason = ghErr?.message ? ` (${ghErr.message})` : ''
      return NextResponse.json(
        {
          error: `GitHub rejected the token${reason}. Use a Classic PAT (ghp_...) with "repo" scope, or a Fine-grained PAT (github_pat_...) with Contents + Administration Read & Write.`,
        },
        { status: userRes.status === 401 ? 401 : 403 }
      )
    }
    const user = await userRes.json()
    const owner: string = user.login

    // 2. Check if repo exists; if not, create it
    const repoCheckRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}`, { headers })
    let repoUrl = `https://github.com/${owner}/${repoName}`

    if (repoCheckRes.status === 404) {
      const createRes = await fetch('https://api.github.com/user/repos', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name: repoName,
          description: body.description || 'Personal Portfolio Website built with AETHERCV AI',
          private: Boolean(body.isPrivate),
          auto_init: false,
        }),
      })
      if (!createRes.ok) {
        const err = await createRes.json().catch(() => ({}))
        return NextResponse.json(
          { error: err.message || 'Failed to create GitHub repository.' },
          { status: createRes.status }
        )
      }
      const created = await createRes.json()
      repoUrl = created.html_url || repoUrl
    } else if (!repoCheckRes.ok) {
      const err = await repoCheckRes.json().catch(() => ({}))
      return NextResponse.json(
        { error: err.message || 'Unable to access GitHub repository.' },
        { status: repoCheckRes.status }
      )
    }

    // 3. Push index.html, vercel.json, and README.md
    await upsertGitHubFile(owner, repoName, 'index.html', body.html, 'feat: publish portfolio site via AETHERCV AI', headers)
    await upsertGitHubFile(owner, repoName, 'vercel.json', body.vercelJson || '{}', 'chore: add vercel config', headers)
    await upsertGitHubFile(owner, repoName, 'README.md', body.readme || '# Portfolio', 'docs: add portfolio README', headers)

    // 4. Optionally enable GitHub Pages (public repos)
    let pagesUrl: string | null = null
    if (body.enablePages && !body.isPrivate) {
      const pagesRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/pages`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          source: { branch: 'main', path: '/' },
        }),
      })
      if (pagesRes.ok || pagesRes.status === 409) {
        pagesUrl = `https://${owner}.github.io/${repoName}/`
      }
    }

    const vercelCloneUrl = `https://vercel.com/new/clone?repository-url=${encodeURIComponent(repoUrl)}&project-name=${encodeURIComponent(repoName)}`

    return NextResponse.json({
      success: true,
      owner,
      repoName,
      repoUrl,
      pagesUrl,
      vercelCloneUrl,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Unexpected error while pushing to GitHub.' },
      { status: 500 }
    )
  }
}
