# Uni Event Website

A web app that puts every Adelaide University club event in one place, so students don't have to follow  Instagram accounts to find out what's on.

🔗 **Live site:** [no live site currently]

> Work in progress: aiming to launch for O'Week 2027.

## Features (so far)

- Events feed showing upcoming club events, sorted by date
- Automated scraper that pulls club events from the AUSA website every 6 hours
- Deduplication, so the same event is never saved twice

**Coming next:** free food filter, event pages, uni email login, club execs posting events, and a map of cheap food spots near campus.

## Tech stack

| Part | Tech |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Database | Supabase (Postgres) with row level security |
| Scraper | Python (requests, BeautifulSoup) |
| Automation | GitHub Actions (runs the scraper on a schedule) |
| Hosting | Vercel |

## How it works

```
AUSA website → Python scraper → Supabase database → Next.js website
```

1. A GitHub Action runs `scraper/scrape_ausa.py` every 6 hours.
2. The scraper downloads the AUSA club events page and extracts each event's title, club, date, time and location.
3. It saves them to Supabase using an upsert on the event's URL, so re-running it updates events instead of duplicating them.
4. The website reads events from the same database and displays them.

The database structure is version-controlled as SQL migrations in `supabase/migrations/`.

## Running locally

```bash
# Website
npm install
npm run dev        # needs .env.local with the Supabase URL and publishable key

# Scraper
cd scraper
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python scrape_ausa.py --dry-run   # needs .env with the Supabase URL and secret key
```

## Author

Built by Alessio Fantasia, Computer Science (AI & ML) student at Adelaide University.