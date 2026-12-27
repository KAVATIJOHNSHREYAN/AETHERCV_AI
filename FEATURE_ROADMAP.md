# AETHERCV AI — Feature Expansion Roadmap

> Curated feature ideas tailored to **AETHERCV AI**'s existing ecosystem (AI Resume Suite, Profile Optimizers, and Academic/LTPS Attendance Suite).

---

## 1. AI Resume & Job Hunt Suite (High Impact)

### 1.1 AI Job Application Tracker (`/job-tracker`)
- **What it does:** Kanban board (`Wishlist` → `Applied` → `OA` → `Interview` → `Offer` → `Rejected`) with conversion funnel analytics.
- **Synergy:** Link each application directly to a saved **Resume Builder version**, **Cover Letter**, and **Interview Prep** session.
- **Extras:** Follow-up reminders, recruiter contact notes, and application velocity charts.

### 1.2 AI Cold Email & Referral Outreach Generator (`/outreach`)
- **What it does:** Generates personalized LinkedIn connection notes, referral request DMs, hiring manager cold emails, and post-interview thank-you notes.
- **Synergy:** Pulls context automatically from the user's resume + target role/company.

### 1.3 AI Offer Comparator & Salary Negotiator (`/offer-negotiator`)
- **What it does:** Side-by-side comparison of 2–3 job offers (Base, Bonus, RSU vesting schedule, Signing Bonus, Cost-of-Living, estimated take-home pay) + AI-generated counter-offer email & call scripts.
- **Synergy:** Direct next step after **AI Global Salary Predictor**.

### 1.4 1-Click AI Resume Auto-Tailor (inside `/resume-builder`)
- **What it does:** Paste a Job Description → AI highlights exact bullet points to swap, weaves in missing ATS keywords naturally, and saves it as a new tailored version (e.g., `Resume - Google SWE`).

### 1.5 AI Portfolio Website Generator (`/portfolio-builder`)
- **What it does:** Converts Resume Builder + GitHub Optimizer data into a sleek, responsive personal portfolio website (exportable as HTML/CSS/JS or Next.js template).

---

## 2. Profile Optimizers Expansion

### 2.1 Coding Profile & DSA Optimizer (`/coding-profile`)
- **What it does:** Evaluates LeetCode / HackerRank / Codeforces readiness against target company tiers (FAANG, Product, Startups).
- **Features:** Topic gap heatmap (DP, Graphs, Trees, System Design), Blind 75 / NeetCode 150 tracker, and weekly problem-solving roadmap.

### 2.2 Recruiter Boolean Search & Portfolio Audit
- **What it does:** Simulates how recruiters search for candidates on LinkedIn/GitHub using Boolean strings and scores how high the user's profile ranks.

---

## 3. Academic & Campus Placement Suite (Bridging LTPS + Career)

### 3.1 CGPA / SGPA & Placement Cutoff Calculator (`/cgpa-calculator`)
- **What it does:** Calculates current SGPA/CGPA and tells students the exact grades needed in upcoming semesters to clear company cutoffs (e.g., 7.0, 7.5, 8.0, 8.5 CGPA).
- **Synergy:** Natural companion to **LTPS Calculator**.

### 3.2 Campus Placement Readiness Score (`/placement-hub`)
- **What it does:** A single unified dashboard combining:
  - Academic Eligibility (Attendance % + Condonation status + CGPA)
  - ATS Resume Score
  - LinkedIn & GitHub Profile Scores
  - Mock Interview & Skill Gap Readiness

### 3.3 Smart Bunk / Safe-Leave Calendar Planner (inside `/ltps`)
- **What it does:** Calendar view showing exact days/classes a student can safely skip while staying above 85% (or 75% condonation / 70% Law policy), factoring in holidays and exam dates.

---

## 4. Platform-Wide Upgrades (High Leverage)

### 4.1 Unified Career Profile ("Master Vault")
- **What it does:** Upload or build your resume **once** and automatically sync it across Resume Builder, Analyzer, Cover Letter, Skill Gap Analyzer, Interview Prep, Salary Predictor, LinkedIn, and GitHub Optimizers.

### 4.2 Cloud Sync & User Accounts
- **What it does:** Optional sign-in (Google / GitHub) to sync saved resumes, interview scores, job applications, and attendance data across mobile and desktop (currently `localStorage`-only).

### 4.3 Chrome Extension (1-Click JD Match & Autofill)
- **What it does:** While browsing LinkedIn, Indeed, or Workday, shows an instant ATS match badge against the user's Master Vault resume and opens AETHERCV AI with the JD pre-filled.

---

## Recommended Build Order (Quickest Wins First)

1. **Unified Career Profile ("Master Vault")** — multiplies the value of all 8 existing AI tools.
2. **AI Cold Email & Referral Outreach Generator** — fast to build, reuses Cover Letter architecture.
3. **CGPA / SGPA Cutoff Calculator** — huge value for your existing LTPS student audience.
4. **AI Job Application Tracker** — turns AETHERCV AI from a one-time tool into a daily-use platform.
5. **AI Offer Comparator & Negotiator** — pairs directly with Global Salary Predictor.
