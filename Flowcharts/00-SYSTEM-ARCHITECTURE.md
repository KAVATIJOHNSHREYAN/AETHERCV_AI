# 00 — AETHERCV AI Master System Architecture & Tech Stack

## Tech Stack Used
| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router) + React 18 + TypeScript | SSR/CSR pages, API route handlers |
| **Styling & Motion** | Tailwind CSS 3 + Framer Motion + Lucide Icons | Responsive UI, Midnight Dark & Crimson-Peach Light themes |
| **PDF Generation** | `jspdf` (client-side) | 42-Day Roadmap PDF, 1-Question-Per-Page Report Cards, Resume A4 PDF |
| **AI & Voice** | Gemini 2.0 Flash API + Web Speech API (`SpeechRecognition` & `speechSynthesis`) | Live Conversational AI Interviewer |
| **External Integrations** | KL University ERP Proxy, LeetCode GraphQL, Codeforces API, CodeChef Scraper, GitHub REST API, Vercel Deployments API | Live data sync & real 1-click deployment |
| **Client Persistence** | Browser `localStorage` | Error Log / Flashcards, Roadmap progress, Resume drafts |

## Master Platform Flowchart

```mermaid
flowchart TD
    User["Student / Candidate Browser"] --> NextApp["Next.js 15 App Router (Vercel)"]

    NextApp --> Nav["Header Navigation + Dual Theme Engine"]
    Nav --> M1["LTPS & KL ERP Suite"]
    Nav --> M2["Interview & Exam Prep"]
    Nav --> M3["CS Fundamentals"]
    Nav --> M4["AI Resume Suite"]
    Nav --> M5["Profile Optimizers"]

    M1 --> API1["/api/login, /api/captcha, /api/fetch-attendance, /api/exam-portal, /api/parse-ocr"]
    M2 --> API2["/api/interview-prep/live-chat, /api/coding-profile/sync"]
    M3 --> Store["Browser localStorage (Error Log & Flashcards)"]
    M2 --> Store
    M4 --> API4["/api/resume/parse, /api/resume-builder/ai, /api/cover-letter/generate"]
    M5 --> API5["/api/portfolio-builder/github-deploy, /api/portfolio-builder/vercel-deploy"]

    API1 --> Ext1["KL University ERP Portal"]
    API2 --> Ext2["Gemini API / LeetCode / Codeforces / CodeChef"]
    API5 --> Ext5["GitHub REST API & Vercel v13 API"]
```
