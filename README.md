# StudyHub

StudyHub is a full-stack academic workspace for managing subjects, assignments, quizzes, notes, tasks, notifications, and study progress in one place. It uses React and Vite for the interface, an Express server for the API, and SQLite for local persistence.

## Project Note

I started StudyHub before joining university as a personal challenge and a practical way to understand how modern software is designed and built. At that stage, I wanted to move beyond tutorials and learn by creating something that felt like a real product: an application with multiple views, persistent data, connected features, user workflows, and a backend that could support the interface.

The project was developed through vibe coding and AI-assisted development. I used that process as a learning tool to explore ideas quickly, understand unfamiliar patterns, test assumptions, debug unexpected behavior, and see how individual technical decisions affect a complete application. The important part of the experiment was not simply generating code, but reviewing it, connecting the pieces, testing whether features actually worked, and gradually improving the result.

Building StudyHub helped me learn about React component structure, TypeScript, Express APIs, SQLite data modelling, CRUD workflows, state management, responsive layouts, file uploads, notifications, validation, and production builds. It also gave me practical experience with the less visible parts of software development: handling edge cases, keeping related data consistent, documenting setup steps, testing core logic, and preparing a project for other people to run.

This repository is primarily a learning and experimentation project rather than a polished production product. Some parts are still evolving, and the code reflects an iterative build process. I am sharing it openly as part of developing my GitHub portfolio and documenting how I learn: by starting with an idea, building it into something functional, finding what breaks, and improving it step by step.

## Features

- Dashboard with study streaks, progress, priorities, and upcoming work
- Subject pages with linked assignments, quizzes, notes, syllabus topics, and resources
- CRUD workflows for assignments, quizzes, notes, and tasks
- Calendar, global search, notifications, onboarding, and responsive mobile navigation
- Local file uploads and data export support
- Optional Gemini-powered features through a server-side API key

## Requirements

- Node.js 20 or newer
- npm

## Getting Started

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`. On Windows, create `.env` by copying `.env.example` in File Explorer or PowerShell. The app creates its SQLite database and upload directory automatically.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Server port. Defaults to `3000`. |
| `GEMINI_API_KEY` | No | Enables Gemini-powered features. Keep this value in `.env`; never commit it. |
| `APP_URL` | No | Public app URL used by hosted integrations. |

## Commands

```bash
npm run dev       # Start the development server
npm run build     # Build the frontend and production server bundle
npm start         # Run the production server after npm run build
npm run lint      # Type-check the project
npm test          # Run the automated tests
```

## Data and Privacy

Local runtime data is stored in `studyhub.db` and uploaded files are stored in `uploads/`. Both paths are ignored by Git. Do not commit `.env` files, database files, uploaded content, or generated build output.

## Project Structure

```text
src/components/   React views and shared UI components
src/context/      Application state and refresh subscriptions
src/db/           SQLite schema and database access
src/utils/        Academic, date, storage, and runtime helpers
server.ts         Express API and development/production server
tests/            Node test-runner coverage for core workflows
```
