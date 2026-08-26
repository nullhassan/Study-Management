# StudyHub

StudyHub is a full-stack academic workspace for managing subjects, assignments, quizzes, notes, tasks, notifications, and study progress in one place. It uses React and Vite for the interface, an Express server for the API, and SQLite for local persistence.

## Project Story and Learning Journey

I started StudyHub before joining university as a personal challenge and a practical way to understand how modern software is designed and built. I wanted to move beyond tutorials and create something that felt like a real product: an application with multiple views, persistent data, connected features, user workflows, and a backend that could support the interface.

### Prompt Engineering and AI-Assisted Development

This project was developed through vibe coding, prompt engineering, and AI-assisted development. I used prompts to turn broad ideas into smaller technical requirements, explore possible implementations, generate starting points, and iterate on features. I learned that effective prompt engineering is not only about asking an AI to write code. It also involves providing useful context, describing expected behaviour precisely, breaking complex work into manageable steps, reviewing the response critically, and refining the prompt when the result does not match the goal.

AI was used as a development partner for brainstorming, UI exploration, debugging, refactoring, documentation, and test planning. The generated code was then connected, reviewed, run, and tested inside the project. This process helped me understand the difference between code that looks correct and code that actually works when features, data, APIs, and user interactions meet in a real application.

### What I Learned

Building StudyHub gave me practical experience with React component structure, TypeScript, Express APIs, SQLite data modelling, CRUD workflows, state management, responsive layouts, file uploads, notifications, validation, and production builds. It also introduced me to the less visible parts of software development: handling edge cases, keeping related data consistent, investigating failures, documenting setup steps, testing core logic, and preparing a project for other people to run.

This project is primarily a learning and experimentation project rather than a polished production product. Some parts are still evolving, and the code reflects an iterative build process. I am sharing it openly as part of developing my GitHub portfolio and documenting how I learn: by starting with an idea, using modern tools to explore it, checking what actually works, finding what breaks, and improving it step by step.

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
