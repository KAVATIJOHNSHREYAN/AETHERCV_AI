# 03 — Live AI Interviewer & Coding Profile Optimizer Flowchart

## 1. Live AI Interviewer (`/interview-prep`)
- Uses **Web Speech API** (`SpeechRecognition` for mic input, `speechSynthesis` for AI voice output) + `/api/interview-prep/live-chat`.
- Calls **Gemini 2.0 Flash** when `GEMINI_API_KEY` is present, with a deterministic real-time interviewer fallback so it never breaks.

```mermaid
sequenceDiagram
    participant C as Candidate (Voice / Text)
    participant UI as LiveAIInterviewer UI
    participant API as /api/interview-prep/live-chat
    participant LLM as Gemini 2.0 Flash (or Fallback Engine)

    C->>UI: Select Company, Role, Round & Click Start
    UI->>API: POST action="start"
    API->>LLM: Generate Greeting + Q1
    LLM-->>API: Question 1
    API-->>UI: Display & Speak Question 1 (TTS)

    C->>UI: Speak (Mic) or Type Answer
    UI->>API: POST action="reply" (answer + history)
    API->>LLM: Evaluate (/10 + tips) & Generate Next Question
    API-->>UI: Show Live Coach Card + Speak Next Question

    C->>UI: Click "End Interview & Get Scorecard"
    UI->>API: POST action="finish"
    API-->>UI: Hiring Committee Scorecard (Communication, Tech, Problem Solving, Verdict)
```

## 2. Coding Profile & DSA Optimizer (`/coding-profile`)

```mermaid
flowchart LR
    Input["Enter Handle(s) + Target Tier (FAANG / Product / Startup)"] --> SyncAPI["POST /api/coding-profile/sync"]
    SyncAPI --> LC["LeetCode GraphQL API"]
    SyncAPI --> CF["Codeforces Public API"]
    SyncAPI --> CC["CodeChef Public Profile"]
    LC & CF & CC --> Merge["Aggregate Real Solved Counts & Contest Rating"]
    Merge --> UI["Readiness Score + Topic Gap Heatmap + Blind 75 / NeetCode 150 + 8-Week Roadmap"]
```
