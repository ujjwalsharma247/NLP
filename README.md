# Voice2Work – Converting Messy Voice Notes into Actionable Service Requests

**IIIT Kota · Natural Language Processing Lab (AIP303) · Team Synapse Surge**

Voice2Work is a client-side web application that converts unstructured campus maintenance voice and text complaints in **Hindi, English, and Hinglish** into structured, department-routed work orders—with zero backend, database, or paid API dependencies.

## Features

- **Role-Based Dashboards & Shared Sync**:
  - **Admin (`Ajay Nehra`)**: Full oversight across reports, work orders, verification, duplicate detection, technician routing, unassigned/overdue queues, analytics, and data exports.
  - **Teacher (`Ms. Shibna Hussain`)** & **Students (`Yash Raj Ravi`, `Saurabh Kriplani`, `Ujjwal Sharma`)**: Independent complaint submission (voice recording via `MediaRecorder`, Web Speech API live dictation, audio upload, or text), isolated complaint tracking, status timelines, clarification replies, and post-resolution feedback.
  - **Maintenance Worker (`Ramesh Kumar` & department technicians)**: Department-scoped assigned task workspace with Accept, Start, Hold, Progress Notes, Resource Requests, Completion Evidence photo upload, and Complete actions.
- **9-Stage Client-Side NLP Engine** (`src/nlp/engine.ts`):
  - Hinglish & Devanagari Hindi normalization (`paani`/`पानी` → `water`, `pankha`/`पंखा` → `fan`, `bijli`/`बिजली` → `electricity`, etc.)
  - Clause-level multi-issue segmentation into independent linked work orders
  - Location, duration, priority (with urgency keyword explanations), and heuristic confidence extraction
  - Weighted Jaccard token similarity duplicate detection
- **Persistence**: Synchronized `localStorage` state with CSV & JSON export/import.

## Demo Login Accounts

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Admin | Ajay Nehra | `admin@voice2work.com` | `admin123` |
| Teacher | Ms. Shibna Hussain | `teacher@voice2work.com` | `teacher123` |
| Student | Yash Raj Ravi | `yash@voice2work.com` | `yash123` |
| Student | Saurabh Kriplani | `saurabh@voice2work.com` | `saurabh123` |
| Student | Ujjwal Sharma | `ujjwal@voice2work.com` | `ujjwal123` |
| Worker (Plumbing) | Ramesh Kumar | `worker@voice2work.com` | `worker123` |

## Running Locally

```bash
npm install
npm run dev
```

Build and lint:

```bash
npm run lint
npm run build
```
