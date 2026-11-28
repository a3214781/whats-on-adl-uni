# What's On Adl Uni

**Every Adelaide Uni club event in one place**, so students don't have to follow 30 Instagram accounts to find out what's on (or where the free food is).

🔗 **Live site: [whatsonadluni.com](https://whatsonadluni.com)**

> Work in progress: launching for O'Week 2027.

<p align="center">
  <img src="docs/preview.png" alt="The app on a phone: the events feed, a free food event, and an event page with a ticket link" width="100%">
</p>
<p align="center"><sub>Mobile view with sample data: events feed · free food event · event details</sub></p>

<p align="center">
  <img src="docs/qr.png" alt="QR code linking to whatsonadluni.com" width="160"><br>
  <sub>Scan to open it on your phone</sub>
</p>

## Features (so far)

**Finding events**
- Events feed showing upcoming club events, sorted by date (finished events drop off automatically)
- 🍕 Free food filter
- Event pages with time, location, what to bring and a link to tickets
- Mobile-first design, since students open it from QR codes around campus

**Going and sharing**
- Add to calendar: one tap on iPhone/Mac (.ics file), or Google Calendar
- Share button that opens the phone's share sheet, so events go straight to group chats
- Link previews: shared event links show a card with the date, title, location and a free food tag

**Behind the scenes**
- Automated scraper that pulls club events from the AUSA website every 6 hours
- Deduplication, so the same event is never saved twice
- Privacy-friendly analytics (Vercel Analytics) to track usage

**Coming next:** "Today" / "This week" filters, a "happening now" badge, club pages, add-to-home-screen, and an AI importer that turns a club's Instagram caption or poster into an event.

## Tech stack

| Part | Tech |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS (dynamic Open Graph images with `next/og`) |
| Database | Supabase (Postgres) with row level security |
| Scraper | Python (requests, BeautifulSoup) |
| Automation | GitHub Actions (runs the scraper on a schedule) |
| Hosting | Vercel (custom domain, Vercel Analytics) |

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