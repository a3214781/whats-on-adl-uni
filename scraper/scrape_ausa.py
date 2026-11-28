"""
Scrapes club events from the AUSA Club Events page and saves them to Supabase.

Usage:
  python scrape_ausa.py --dry-run            # fetch + print, don't save
  python scrape_ausa.py                      # fetch + save to Supabase
  python scrape_ausa.py --file page.html --dry-run   # test on a saved copy of the page
"""

import argparse
import os
import re
from pathlib import Path
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup
from dotenv import load_dotenv

URL = "https://www.ausaadelaide.com.au/community/clubs-societies/clubevents/"
ADELAIDE = ZoneInfo("Australia/Adelaide")

MONTHS = {
    m: i
    for i, m in enumerate(
        [
            "january",
            "february",
            "march",
            "april",
            "may",
            "june",
            "july",
            "august",
            "september",
            "october",
            "november",
            "december",
        ],
        start=1,
    )
}

# Words that suggest an event has free food (a simple first version, not perfect)
FREE_FOOD_WORDS = [
    "free food", "free pizza", "free bbq", "free barbecue", "free lunch",
    "free breakfast", "free dinner", "free snacks", "free drinks", "free coffee",
    "free sausage", "sausage sizzle", "free donuts", "free doughnuts", "free ice cream",
    "food provided", "pizza provided", "lunch provided", "dinner provided",
    "snacks provided", "refreshments provided", "food will be provided",
    "food and drinks provided", "complimentary food", "complimentary drinks",
    "food is on us", "snacks on us", "pizza on us", "free feed",
]

# AUSA hides tags on each event like "msltypeeast" or "msltypeoff-campus"
CAMPUS_TAGS = {
    "east": "City East", "cityeast": "City East", "city-east": "City East",
    "west": "City West", "citywest": "City West", "city-west": "City West",
    "magill": "Magill", "mawsonlakes": "Mawson Lakes", "mawson-lakes": "Mawson Lakes",
    "waite": "Waite", "roseworthy": "Roseworthy", "whyalla": "Whyalla",
    "mountgambier": "Mount Gambier", "mount-gambier": "Mount Gambier",
    "online": "Online", "off-campus": "Off campus",
}

# Backup: guess the campus from words in the location
CAMPUS_WORDS = [
    ("Online", ["online", "zoom", "microsoft teams"]),
    ("Magill", ["magill"]),
    ("Mawson Lakes", ["mawson lakes"]),
    ("Waite", ["waite"]),
    ("Roseworthy", ["roseworthy"]),
    ("Whyalla", ["whyalla"]),
    ("Mount Gambier", ["mount gambier", "mt gambier"]),
    ("City West", ["city west", "west campus", "hawke building", "jeffrey smart", "pridham"]),
    ("City East", ["city east", "east campus", "north terrace", "barr smith", "union house",
                   "hub central", "napier", "ligertwood", "victoria dr", "rumours"]),
]


def detect_campus(item, location):
    """Campus from AUSA's hidden tags first, then from the location text."""
    for cls in item.get("class", []):
        if cls.startswith("msltype"):
            tag = cls[len("msltype"):]
            if tag in CAMPUS_TAGS:
                return CAMPUS_TAGS[tag]
    text = (location or "").lower()
    for campus, words in CAMPUS_WORDS:
        if any(w in text for w in words):
            return campus
    return None


# ---------- 1. Fetch ----------


def fetch_html(file_path=None):
    """Get the page HTML, either from a saved file (for testing) or the live site."""
    if file_path:
        with open(file_path, encoding="utf-8") as f:
            return f.read()
    response = requests.get(
        URL,
        timeout=20,
        headers={
            "User-Agent": "UniEventFinder/0.1 (student project, Adelaide University)"
        },
    )
    response.raise_for_status()  # crash loudly if the site returns an error
    return response.text


# ---------- 2. Parse ----------


def parse_clock(text):
    """'5pm' -> (17, 0), '5:30pm' -> (17, 30), 'midnight' -> (0, 0), 'noon' -> (12, 0)."""
    text = text.strip().lower()
    if text == "midnight":
        return 0, 0
    if text in ("noon", "midday"):
        return 12, 0
    m = re.fullmatch(r"(\d{1,2})(?::(\d{2}))?\s*(am|pm)", text)
    if not m:
        raise ValueError(f"Can't read time: {text!r}")
    hour, minute, ampm = int(m.group(1)), int(m.group(2) or 0), m.group(3)
    if ampm == "pm" and hour != 12:
        hour += 12
    if ampm == "am" and hour == 12:
        hour = 0
    return hour, minute


def guess_year(month, day, today):
    """AUSA doesn't show the year. Use this year, unless the date is well in the past
    (more than 2 months ago), in which case it must be next year."""
    candidate = datetime(today.year, month, day, tzinfo=ADELAIDE)
    if candidate < today - timedelta(days=60):
        return today.year + 1
    return today.year


# Matches e.g. '28th November 5pm - 8pm' or '1st January midnight - 31st December midnight'
TIME_PATTERN = re.compile(
    r"(?P<d1>\d{1,2})(?:st|nd|rd|th)?\s+(?P<m1>[A-Za-z]+)\s+(?P<t1>[\w:]+)"
    r"\s*-\s*"
    r"(?:(?P<d2>\d{1,2})(?:st|nd|rd|th)?\s+(?P<m2>[A-Za-z]+)\s+)?(?P<t2>[\w:]+)"
)


def parse_time_range(text, today):
    """Turn AUSA's time text into (start_datetime, end_datetime)."""
    m = TIME_PATTERN.fullmatch(text.strip())
    if not m:
        raise ValueError(f"Can't read date/time: {text!r}")

    month1 = MONTHS[m.group("m1").lower()]
    day1 = int(m.group("d1"))
    year1 = guess_year(month1, day1, today)
    h, mi = parse_clock(m.group("t1"))
    start = datetime(year1, month1, day1, h, mi, tzinfo=ADELAIDE)

    if m.group("d2"):  # end is on a different day
        month2, day2 = MONTHS[m.group("m2").lower()], int(m.group("d2"))
        year2 = year1 if month2 >= month1 else year1 + 1
    else:  # same day
        year2, month2, day2 = year1, month1, day1
    h, mi = parse_clock(m.group("t2"))
    end = datetime(year2, month2, day2, h, mi, tzinfo=ADELAIDE)

    if end <= start:  # e.g. '10pm - midnight' ends the next day
        end += timedelta(days=1)
    return start, end


def text_of(item, css_class):
    """Get the text inside an element with this class, or None if it's missing/empty."""
    el = item.select_one(f".{css_class}")
    text = el.get_text(" ", strip=True) if el else ""
    return text or None


def parse_events(html, today=None):
    """Find every event on the page and turn it into a dict ready for the database."""
    today = today or datetime.now(ADELAIDE)
    soup = BeautifulSoup(html, "html.parser")
    events, skipped = [], []

    for item in soup.select("div.event_item"):
        link = item.select_one("a.msl_event_name")
        title = link.get_text(strip=True) if link else None
        url = link.get("href") if link else None

        try:
            if not title or not url or "/events/" not in url:
                raise ValueError(
                    "not a normal event page (e.g. a survey link)"
                )

            start, end = parse_time_range(
                text_of(item, "msl_event_time") or "", today
            )
            if end - start > timedelta(days=7):
                raise ValueError(
                    "runs for more than a week, probably not a real event"
                )

            description = text_of(item, "msl_event_description")
            location = text_of(item, "msl_event_location")
            searchable = f"{title} {description or ''}".lower()

            events.append(
                {
                    "club_name": text_of(item, "msl_event_organisation"),
                    "title": title,
                    "description": description,
                    "location": location,
                    "campus": detect_campus(item, location),
                    "is_ticketed": item.select_one(".msl_event_tickets") is not None,
                    "start_time": start.isoformat(),
                    "end_time": end.isoformat(),
                    "is_free_food": any(
                        word in searchable for word in FREE_FOOD_WORDS
                    ),
                    "source": "ausa",
                    "source_url": url,
                }
            )
        except ValueError as e:
            skipped.append(f"{title!r}: {e}")

    return events, skipped


# ---------- 3. Save ----------


def save_events(events):
    """Make sure each club exists, then insert or update each event."""
    from supabase import create_client

    # Load scraper/.env (the file next to this script), wherever you run it from
    env_path = Path(__file__).parent / ".env"
    load_dotenv(env_path)
    url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise SystemExit(
            f"Missing SUPABASE_URL or SUPABASE_SECRET_KEY in {env_path}"
        )
    db = create_client(url, key)

    club_ids = {}
    for name in {e["club_name"] for e in events if e["club_name"]}:
        # Upsert = insert the club, or do nothing if it already exists (name is unique)
        result = (
            db.table("clubs")
            .upsert({"name": name}, on_conflict="name")
            .execute()
        )
        club_ids[name] = result.data[0]["id"]

    # Free food can only ever be switched ON by the scraper. If you ticked it by hand
    # in Supabase, keep it ticked even if the description doesn't mention food.
    urls = [e["source_url"] for e in events]
    ticked = (
        db.table("events")
        .select("source_url")
        .in_("source_url", urls)
        .eq("is_free_food", True)
        .execute()
    )
    already_free_food = {r["source_url"] for r in ticked.data}

    rows = []
    for e in events:
        row = {k: v for k, v in e.items() if k != "club_name"}
        row["club_id"] = club_ids.get(e["club_name"])
        if row["source_url"] in already_free_food:
            row["is_free_food"] = True
        rows.append(row)

    # source_url is unique, so running the scraper twice updates events instead of duplicating them
    db.table("events").upsert(rows, on_conflict="source_url").execute()
    return len(rows)


# ---------- Run ----------


def main():
    parser = argparse.ArgumentParser(description="Scrape AUSA club events")
    parser.add_argument(
        "--dry-run", action="store_true", help="print events, don't save"
    )
    parser.add_argument(
        "--file", help="read a saved HTML file instead of the live site"
    )
    args = parser.parse_args()

    events, skipped = parse_events(fetch_html(args.file))

    print(f"Found {len(events)} events")
    for e in events:
        food = " 🍕" if e["is_free_food"] else ""
        print(
            f"  - {e['title']} | {e['club_name']} | {e['start_time']} | {e['location']}{food}"
        )
    for s in skipped:
        print(f"  (skipped {s})")

    if args.dry_run:
        print("Dry run: nothing saved.")
    elif events:
        print(f"Saved {save_events(events)} events to Supabase.")


if __name__ == "__main__":
    main()
