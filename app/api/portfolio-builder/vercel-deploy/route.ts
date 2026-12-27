import { NextRequest, NextResponse } from 'next/server'

interface VercelDeployBody {
  vercelToken: string
  projectName: string
  html: string
  vercelJson: string
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VercelDeployBody
    const token = body.vercelToken?.trim()
    const rawName = body.projectName?.trim() || 'aethercv-portfolio'
    const projectName = rawName
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'aethercv-portfolio'

    if (!token) {
      return NextResponse.json(
        { error: 'Vercel Access Token is required for instant API deployment.' },
        { status: 400 }
      )
    }

    if (!body.html) {
      return NextResponse.json(
        { error: 'Generated portfolio HTML is missing.' },
        { status: 400 }
      )
    }

    const deployRes = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: projectName,
        target: 'production',
        files: [
          {
            file: 'index.html',
            data: body.html,
          },
          {
            file: 'vercel.json',
            data: body.vercelJson || '{"cleanUrls":true}',
          },
        ],
        projectSettings: {
          framework: null,
        },
      }),
    })

    const result = await deployRes.json().catch(() => ({}))

    if (!deployRes.ok) {
      const message = result?.error?.message || result?.message || 'Vercel deployment failed. Check your Vercel token.'
      return NextResponse.json({ error: message }, { status: deployRes.status })
    }

    const liveUrl = result.url ? (result.url.startsWith('http') ? result.url : `https://${result.url}`) : null

    return NextResponse.json({
      success: true,
      projectName,
      deploymentId: result.id,
      deploymentUrl: liveUrl,
      inspectorUrl: result.inspectorUrl || null,
      readyState: result.readyState || 'BUILDING',
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Unexpected error while deploying to Vercel.' },
      { status: 500 }
    )
  }
}
