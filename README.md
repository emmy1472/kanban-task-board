# 📋 Kanban Task Board

**Live demo → [kanban-task-board-emmy.vercel.app](https://kanban-task-board-emmy.vercel.app)** (click **"Try it as a guest"**, no sign-up needed)

A Trello-style task board with drag-and-drop, user accounts and cloud sync. Each user's tasks are private, which is enforced in the database with Postgres Row Level Security.

![The board in dark mode](docs/screenshot.jpg)

![Sign-in screen in light mode](docs/sign-in.jpg)

## Features

- **Drag and drop** cards between *To do*, *In progress* and *Done*, and reorder them within a column (mouse, touch and keyboard)
- **Create, edit and delete** tasks with a title, description and priority
- **Accounts:** email and password sign-up, or a one-click **guest session** (Supabase anonymous auth)
- **Optimistic updates:** the UI changes instantly and rolls back if the save fails
- **Fractional ordering:** a move writes only one row, instead of renumbering the whole column
- Inline "add task" composer, a side panel for editing that saves automatically, and keyboard shortcuts (`N` for a new task, `/` to filter)
- Filter tasks, light and dark mode, and a responsive layout
- **Local demo mode:** with no Supabase keys set, the app runs entirely in the browser

## Tech stack

| | |
|---|---|
| Frontend | React 19, TypeScript, Vite, dnd-kit |
| UI | Tailwind CSS v4 (design tokens via `@theme`), Radix UI Dialog, Lucide icons |
| Type | Instrument Serif (display), Geist (UI), Geist Mono (metadata) |
| Backend | Supabase (Postgres, Auth, Row Level Security) |
| Testing | Vitest (ordering logic) |
| Hosting | Vercel |

### How it's built

- `src/kanban.ts`: pure board logic (columns, fractional positions), unit-tested
- `src/store.ts`: a `TaskStore` interface with two implementations, Supabase and localStorage, so the UI doesn't depend on where the data lives
- `supabase/schema.sql`: table, index and RLS policy

## Design

The look is called "paper and ink": warm paper, near-black ink and one vermilion accent colour. It uses a serif display font for headings and a monospace font for metadata, with hairline rules instead of heavy fills. All colours and fonts are defined once as tokens in [`src/styles.css`](src/styles.css), and dark mode just swaps the tokens.

## Run it locally

```bash
npm install
cp .env.example .env.local   # optional: add your Supabase URL + anon key
npm run dev
npm test
```

To use Supabase, run `supabase/schema.sql` in the SQL editor and turn on **Anonymous sign-ins** under Authentication → Providers.
