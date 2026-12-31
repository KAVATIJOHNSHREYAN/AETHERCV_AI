# 01 — Attendance Calculators, OCR & Live KL ERP Flowchart

## How It Runs
1. **Manual Calculators (`/ltps`, `/simple`):** 100% client-side computation using KL University LTPS weights (`L=1.0`, `T=0.25`, `P=0.5`, `S=0.25`) and 85% / 75% condonation rules.
2. **Screenshot OCR (`/screenshot`):** Sends uploaded image to `/api/parse-ocr`, extracts attended/conducted hours, and feeds them directly into the attendance calculator.
3. **Live KL ERP Attendance & Exam Seating Room (`/login`, `/dashboard`, `/exam-portal`):** Proxies session cookies & CAPTCHA securely in real time without storing credentials in any database.

## Live KL ERP Sequence Diagram

```mermaid
sequenceDiagram
    participant U as Student Browser
    participant API as Next.js API Routes
    participant ERP as KL University ERP

    U->>API: GET /api/captcha
    API->>ERP: Fetch login page + CAPTCHA image + PHPSESSID
    ERP-->>API: CAPTCHA + Session Cookie
    API-->>U: Base64 CAPTCHA + Cookie Token

    U->>API: POST /api/login (Roll No, Password, CAPTCHA, Cookie)
    API->>ERP: Submit ERP login form with Session Cookie
    ERP-->>API: Authenticated Session
    API-->>U: Redirect to /dashboard or /exam-portal

    U->>API: POST /api/fetch-attendance or /api/exam-portal
    API->>ERP: Scrape live Attendance / Exam Seating HTML table
    ERP-->>API: Structured JSON rows
    API-->>U: Render Subject Attendance / Room & Seat Table
```
