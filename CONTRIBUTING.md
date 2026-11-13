# Contributing

OS Organizer is a tool for people preparing for open source programs, so it should be easy for newcomers to contribute to. Small fixes are as welcome as features.

## Run it

```bash
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm db:seed        # demo data with made-up orgs
pnpm dev            # http://localhost:3000
```

You need Node 22 or newer and pnpm. Nothing else is required: GitHub, Discord and Gmail are optional, and the demo data shows every screen without them.

Before you open a pull request:

```bash
pnpm lint
pnpm typecheck
pnpm test           # unit tests: Today rules, issue search, backup round trip
pnpm test:sync      # offline test of the GitHub sync logic
pnpm build && pnpm test:public   # the public pages show no private data
```

CI runs all of these. If you change how a Today action is chosen, add a case to `tests/next-actions.test.ts`.

## Easy first contributions

- **Fix a program date.** Edit [`src/data/program-dates.json`](src/data/program-dates.json), set `"estimated": false` and link the official announcement in your PR. This is the most useful change anyone can make during application season.
- **Fix an organization** that the directory merged or named wrongly: [`scripts/directory-manual.json`](scripts/directory-manual.json) (`aliases`, `separate`).
- **Improve a program description** in [`src/data/program-profiles.ts`](src/data/program-profiles.ts), or add a program.
- Pick anything labelled [`good first issue`](https://github.com/Akshats-git/os-organizer-app/labels/good%20first%20issue).

## How the code is laid out

| Path | What lives there |
| --- | --- |
| `src/lib/next-actions.ts` | The rules behind the Today list. Pure functions, covered by `tests/next-actions.test.ts`. |
| `src/lib/issues.ts` | The unclaimed-issue search behind the Issues page. |
| `src/lib/backup.ts` | JSON export and import of every table. |
| `src/lib/github.ts` | GitHub sync: PRs, issues, reviews, contribution rules. |
| `src/db/schema.ts` | Drizzle schema. Run `pnpm db:generate` after changing it and commit the migration. |
| `src/app/(app)` | Pages behind the login. |
| `src/app/(directory)` | The org and program pages. They are public and must never read private data. |
| `bot/`, `integrations/gmail/` | The Discord bot and the Gmail Apps Script. |

Next.js 16 changes some conventions (for example `proxy.ts` replaces `middleware.ts`). When unsure, read the guides in `node_modules/next/dist/docs/`.

## Design

The look is "Platform": transit signage. Repos are lines, contributions are trains, stages are stations. Extend that vocabulary rather than adding cards or new accent colors. Check UI changes at 390px and 1440px, in light and dark, and keep motion to `transform` and `opacity`. Respect `prefers-reduced-motion`.

## Ground rules

- **Never read someone's Discord with a user token.** Self-bots break Discord's terms and get accounts banned. The bot lives in your own server and you forward messages to it.
- **Keep private data out of public pages.** Anything under `src/app/(directory)` is visible to the whole internet.
- One change per pull request, with a short description of what and why. Screenshots for anything visual.
- Be kind. Many people here are making their first open source contribution.

## License

By contributing you agree your work is released under the [MIT License](LICENSE).
