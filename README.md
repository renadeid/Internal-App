# Company Hub (Roaya Connect)

An internal workspace that brings projects, tasks, marketing campaigns, deliverables and shared assets into one place, with permissions that follow each person's role.

**[Open the app](https://roaya-connect.vercel.app)** (sign-in required)

## What it does

- **Projects and tasks:** project boards, checklists, due dates, reminders and task invitations
- **Marketing workspace:** campaigns, deliverables and approvals
- **Department requests:** send a request, have it reviewed, and turn it into a task
- **Assets and knowledge base:** shared files, company articles and app guides
- **External viewers:** read-only project snapshots through links that expire and can be revoked
- **Roles:** Super admin, Admin, Team lead, Member and Viewer, enforced in the database with Row Level Security

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui and Supabase (Auth, PostgreSQL, Storage). Tests run on Vitest.

## Run locally

```bash
npm install
cp .env.example .env.local   # add your Supabase URL and publishable key
npm run dev
```

Then open http://localhost:3000. The database migrations are in `supabase/migrations`.

| Command | What it does |
| :--- | :--- |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the unit tests |
| `npm run build` | Creates a production build |

## Documentation

- [Database implementation](docs/database-implementation.md)
- [Admin role](docs/admin-role.md) and [Super admin](docs/super-admin.md)
- [Department requests](docs/department-requests.md)
- [Knowledge base](docs/knowledge-base.md)
- [Public viewer links](docs/public-viewer-links.md)
- [Design system](docs/roaya-design-system.md)
- [Deployment](docs/deployment.md)

Designed and built by [Renad Eid](https://github.com/renadeid).
