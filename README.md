# OS Organizer

[![CI](https://github.com/Akshats-git/os-organizer-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Akshats-git/os-organizer-app/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-14223d.svg)](LICENSE)

A personal command center for open source program prep (GSoC, LFX, Summer of Bitcoin, Outreachy, ESoC).

Every repo you target is a **line**. Every contribution is a **loop** that travels its stations:
**Ask → Approved → Issue → PR → Merged**. Repos that don't need an ask start later on the line.

![Lines: each repo is a metro line, each contribution a train moving toward Merged](docs/screenshots/lines.png)

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/today.png" alt="Today: what needs you now, ranked"></td>
    <td width="50%"><img src="docs/screenshots/repo.png" alt="A repo page: timeline, maintainer rhythm, pre-PR checklist"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/directory.png" alt="The org directory: 720 organizations with tech stack and how often they return"></td>
    <td><img src="docs/screenshots/lines-dark.png" alt="Lines in dark mode"></td>
  </tr>
</table>

**Try the directory without installing anything:** the org and program pages need no login and no setup. Run the app and open `/orgs`.

## What it does

- **Today**: what needs you now, ranked. Covers review comments, failing checks, merge conflicts, claims about to lapse, asks with no reply, PRs waiting past the repo's usual reply time, and lines going cold. Includes a "Copy message" draft for polite follow-ups, which you can rewrite in Settings. Snooze or dismiss anything for 1 to 30 days, and set reminders to follow up with a person.
- **Lines**: the network map. Select a train to move it along, link the issue or PR, or drop it.
- **Issues**: open issues across your lines that nobody has claimed (no assignee, no linked PR, labelled "good first issue" or "help wanted"). **Track** starts a loop with the issue attached.
- **Repo pages**: timeline, presence over 8 weeks, maintainer rhythm (median time to first reply), a pre-PR checklist read from `CONTRIBUTING.md` and the PR template (ticked per loop, so each PR keeps its own progress), people with their local time, setup notes, and a **proof pack** that copies your PRs as a Markdown table for proposals.
- **Portfolio**: every PR, issue and review across all repos, with languages and a proposal-ready Markdown export.
- **Inbox**: forwarded Discord messages, labelled Gmail threads and GitHub mentions. Filing one as an approval moves the waiting loop to *Approved*.
- **Orgs**: 720 past GSoC, LFX, Summer of Bitcoin and Outreachy organizations. Pick several technologies and they are ranked by how many each one uses. No login needed.
- **Programs**: a 12-month view of every program's dates, plus an `.ics` feed with claim deadlines.
- **⌘K**: jump anywhere, or paste a GitHub or Discord link to start a loop from it.

## Run it

You need Node 22 or newer and [pnpm](https://pnpm.io). Nothing else: GitHub, Discord and Gmail are optional, and the demo data shows every screen.

```bash
pnpm install
cp .env.example .env      # fill in what you use
pnpm db:migrate
pnpm db:seed              # demo data with made-up orgs; clear it from Settings
pnpm dev
```

| Command | What it does |
| --- | --- |
| `pnpm dev` | Migrates, then starts the app |
| `pnpm sync` | One GitHub sync (put it in cron every 15 min) |
| `pnpm bot` | Starts the Discord bot |
| `pnpm db:reset` | Wipes and reseeds demo data |
| `pnpm test` | Unit tests: Today rules, issue search, tech filters, backup round trip |
| `pnpm test:sync` | Offline test of the GitHub sync logic |
| `pnpm test:public` | After a build: checks public pages show no private data and private pages need the login |
| `pnpm db:export [file]` | Writes all your data to a JSON file (also a download in Settings) |
| `pnpm db:import file [--replace]` | Restores a backup into a migrated database |
| `pnpm db:push-data` | Copies your local data into a hosted database |
| `pnpm dates:sync` | Merges the committed program dates into your database (never overwrites a date you confirmed) |

## Program dates

Program dates are shared data in [`src/data/program-dates.json`](src/data/program-dates.json), marked `estimated` until the program announces them. `pnpm db:seed` loads them, and `pnpm dates:sync` merges updates into an existing database: it adds new dates and moves ones you still have marked estimated, but never touches a date you confirmed or typed yourself. When a program publishes real dates, send a pull request that sets `"estimated": false` and links the announcement.

## Program directory

`/programs/[id]` and `/orgs` describe GSoC, LFX, Summer of Bitcoin and Outreachy and list every organization that has taken part, with its tech stack and how regularly it comes back. The data is committed in `src/data/directory/directory.json`, so it needs no database and no network at runtime. These pages are **public**: anyone can read them without signing in, and they never show your repos (visitors get a bare shell with no sidebar). Set `PUBLIC_DIRECTORY=off` to put them behind the login too.

```bash
pnpm directory:build           # refetch public sources (cached in .cache/), rewrite the JSON
pnpm directory:build --fresh   # ignore the cache
```

Run it once per cycle. Sources are the GSoC archive API, the LFX Mentorship API, Outreachy's per-round intern pages, and a headless render of summerofbitcoin.org. Only organization-level facts are stored. Fix a wrongly merged or renamed organization in `scripts/directory-manual.json` (`aliases`, `separate`). The written program descriptions are in `src/data/program-profiles.ts`.

## Deploy (free)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAkshats-git%2Fos-organizer-app&env=DATABASE_URL,DATABASE_AUTH_TOKEN,APP_PASSWORD,SESSION_SECRET,INGEST_SECRET,GITHUB_TOKEN&envDescription=A%20Turso%20database%2C%20a%20login%20password%2C%20random%20secrets%20and%20a%20GitHub%20token&envLink=https%3A%2F%2Fgithub.com%2FAkshats-git%2Fos-organizer-app%23deploy-free)

The web app runs on **Vercel** and the database on **Turso** (hosted libSQL, the same engine as the local file). Both have free plans. After the first deploy, open **Settings**: its setup check lists what is still missing. Every deploy runs `pnpm dates:sync` before building (see `vercel.json`), so the hosted database picks up new programs and dates from `src/data/program-dates.json` on its own.

1. **Database.** Create a Turso database and copy its URL (`libsql://…`) and a token. Then copy your local data across:
   ```bash
   TARGET_DATABASE_URL=libsql://… TARGET_DATABASE_AUTH_TOKEN=… pnpm db:push-data
   ```
   It migrates the hosted database first and refuses to overwrite rows unless you pass `--replace`.
2. **Web app.** Import the GitHub repo in Vercel. Add these environment variables: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `APP_PASSWORD`, `SESSION_SECRET` (`openssl rand -base64 32`), `INGEST_SECRET`, `GITHUB_TOKEN`, and optionally `DISCORD_WEBHOOK_URL`. `vercel.json` runs migrations on each build. In Settings → Functions, set the region to the one nearest your Turso database.
3. **Gmail and sync.** In the Apps Script's properties, set `APP_URL` to your Vercel URL, then run `setup()` again. It forwards labelled mail every 5 minutes, syncs GitHub every 15 minutes and sends the morning briefing.
4. **Calendar.** Re-subscribe to the `.ics` feed from the Programs page, because its URL now uses the new domain.

Every page asks for `APP_PASSWORD`. Signing in lasts 30 days, and changing the password signs out every device. The `/api/*` routes still use `INGEST_SECRET`.

## Integrations

**GitHub.** Set `GITHUB_TOKEN` to a classic token with `notifications` and `read:user`. Sync pulls your PRs, issues and reviews per tracked repo and attaches them to loops. A PR that closes an issue joins that issue's loop. It also detects other people's PRs on issues you've claimed and reads contribution rules weekly.

**Discord.** Bots can't read servers they weren't added to, and self-bots break Discord's terms. So the bot lives in *your* private server: forward any maintainer message into your `#inbox` channel, and the bot files it and replies with buttons. Set the org's server ID on a repo, and messages from that server are matched to it automatically. `/today` lists the day's actions. Set `DISCORD_WEBHOOK_URL` for alerts on merges, requested changes, failing checks and claim collisions.

**Gmail.** `integrations/gmail/Code.gs` is an Apps Script that runs in your own Google account. It forwards threads labelled `os-organizer` every 5 minutes, with no OAuth app to verify. Use it for mailing lists, program emails and mentors. GitHub activity comes from the API instead.

**Endpoints** (all take `INGEST_SECRET` via the `x-ingest-secret` header or `?key=`):
`POST /api/inbox`, `POST /api/inbox/:id/file`, `GET|POST /api/sync`, `GET /api/today`, `GET /api/calendar`.

## Design

Theme "Platform": transit signage. Concrete page (`#E7EBEF`), signal-navy ink (`#14223D`), Barlow Condensed for names, stations and numerals, Atkinson Hyperlegible Next for body text. Repo line colors are a fixed 8-slot palette, validated for color-vision-deficiency separation in light and dark. Label text on each line color uses whichever of white or ink reads better. The one signature motion is a train sliding to its next station.

## Stack

Next.js 16 (App Router, server actions), React 19, Tailwind CSS 4, Motion, Drizzle ORM on libSQL/SQLite, cmdk, discord.js.

## Contributing

Ideas, bug reports and pull requests are welcome, and so are small ones: fixing a program date or a wrongly merged organization is a good first contribution. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, where things live and the ground rules. Open an issue with the templates for bugs, ideas or data fixes.

## License

[MIT](LICENSE)
