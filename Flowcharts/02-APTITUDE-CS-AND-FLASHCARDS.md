# 02 — Aptitude (98 Topics), Core CS & Smart Flashcards Flowchart

## How It Runs
- **Aptitude Prep (`/aptitude-prep`):** Uses `topics-catalog.ts` (98 topics), `generator.ts` + `advanced-generator.ts` (7 difficulty levels, 6 practice modes, 8 interactive question types), and `jspdf` for the 42-Day Roadmap PDF and 1-Question-Per-Page Report Card PDF.
- **Core CS Fundamentals (`/cs-fundamentals`):** Uses `lib/cs-fundamentals/data.ts` (OS, DBMS, CN, OOPs, SQL) with the same strict one-way mock engine and Report Card PDF generator.
- **Smart Error Log & Flashcards (`/revision-deck`):** Automatically receives every wrong or flagged question via `lib/revision-deck/store.ts` (`localStorage`).

## Exam Engine & Auto-Revision State Flow

```mermaid
flowchart TD
    Start["Select Aptitude (/aptitude-prep) or Core CS (/cs-fundamentals)"] --> Mode{"Choose Tab"}
    Mode --> Tricks["Cheat Sheets / 98-Topic Tricks + 42-Day PDF"]
    Mode --> Practice["Unlimited Practice"]
    Mode --> Mock["Unlimited Mock Test"]

    Mock --> Diff{"Difficulty Mode?"}
    Diff -->|"Easy / Intermediate / Hard"| NoTimer["No Timer - Self-Paced"]
    Diff -->|"Complex Mode"| Timer59["59s Per-Question Timer (Auto-Skip on 0s)"]

    NoTimer --> QLoop["Answer or Flag Question -> Next (One-Way Only)"]
    Timer59 --> QLoop

    QLoop --> Finish["Finish Test -> Results Screen"]
    Finish --> ReportPDF["1-Question-Per-Page Report Card PDF (Download / Open Directly)"]
    Finish --> AutoLog["Auto-Log Wrong & Flagged Questions"]
    Practice -->|"Incorrect Answer"| AutoLog

    AutoLog --> Deck["Smart Error Log & Flip Flashcard Deck (/revision-deck)"]
    Deck --> Mastery["Flip Card -> Mark Mastered or Keep Reviewing"]
```
