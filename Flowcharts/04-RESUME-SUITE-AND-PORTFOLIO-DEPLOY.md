# 04 — AI Resume Suite, Profile Optimizers & Portfolio Deployer Flowchart

## 1. AI Resume Builder, Analyzer & Cover Letter

```mermaid
flowchart TD
    Source["Resume Input (Manual Form / PDF / DOCX / GitHub Import)"] --> Builder["AI Resume Builder (/resume-builder)"]
    Source --> Analyzer["AI Resume Analyzer (/resume-analyzer)"]
    Source --> Cover["AI Cover Letter (/cover-letter)"]
    Source --> SkillGap["AI Skill Gap Analyzer (/skill-gap-analyzer)"]

    Builder --> Templates["15 ATS Templates + Live 100-Pt ATS Score"]
    Templates --> ExportA4["Strict 1-Page A4 PDF / Word / Markdown Export"]
    Analyzer --> ParseAPI["/api/resume/parse -> 8-Pillar ATS Audit + STAR Rewrites"]
    Cover --> CoverAPI["/api/cover-letter/generate -> Tailored Letter + DOCX"]
```

## 2. AI Portfolio Builder — Live GitHub & Vercel Deployment (`/portfolio-builder`)

```mermaid
sequenceDiagram
    participant U as User Browser
    participant Gen as Static HTML/CSS/JS Generator (8 Templates)
    participant GH as /api/portfolio-builder/github-deploy
    participant VC as /api/portfolio-builder/vercel-deploy

    U->>Gen: Pick Template, Colors, Content & Live Preview
    Gen-->>U: Self-contained index.html + vercel.json + README.md

    alt Option A: Zero-Token Download
        U->>U: Download index.html directly
    else Option B: Push to GitHub (Free Classic PAT)
        U->>GH: POST (GitHub PAT, repoName, html)
        GH-->>U: Creates Repo + Pushes Files + Live GitHub Repo URL
    else Option C: Deploy to Vercel (Free Hobby Token)
        U->>VC: POST (Vercel Token, projectName, html)
        VC-->>U: Instant Live Production URL (*.vercel.app)
    end
```
