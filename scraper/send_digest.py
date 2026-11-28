"""
Sends the weekly "free food on campus" email to everyone on the list.

Usage:
  python send_digest.py --dry-run    # build the email and save a preview, send nothing
  python send_digest.py              # send for real (needs RESEND_API_KEY)

Needs in scraper/.env (or GitHub Secrets):
  SUPABASE_URL, SUPABASE_SECRET_KEY, RESEND_API_KEY,
  DIGEST_FROM  e.g. What's On Adl Uni <hello@whatsonadluni.com>
"""

import argparse
import html
import os
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
from dotenv import load_dotenv

ADELAIDE = ZoneInfo("Australia/Adelaide")
SITE = "https://whatsonadluni.com"
RESEND_BATCH_URL = "https://api.resend.com/emails/batch"


def connect():
    from supabase import create_client

    load_dotenv(Path(__file__).parent / ".env")
    url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SECRET_KEY")
    if not url or not key:
        raise SystemExit("Missing SUPABASE_URL or SUPABASE_SECRET_KEY")
    return create_client(url, key)


def this_weeks_free_food(db, now):
    """Free food events starting in the next 7 days."""
    result = (
        db.table("events")
        .select("id, title, location, start_time, end_time, clubs(name)")
        .eq("is_free_food", True)
        .gte("start_time", now.isoformat())
        .lt("start_time", (now + timedelta(days=7)).isoformat())
        .order("start_time")
        .execute()
    )
    return result.data


def active_subscribers(db):
    """Everyone who hasn't unsubscribed. Pages through in case the list gets big."""
    people, start = [], 0
    while True:
        batch = (
            db.table("subscribers")
            .select("email, token")
            .is_("unsubscribed_at", "null")
            .range(start, start + 999)
            .execute()
            .data
        )
        people += batch
        if len(batch) < 1000:
            return people
        start += 1000


def when(event):
    start = datetime.fromisoformat(event["start_time"]).astimezone(ADELAIDE)
    text = start.strftime("%a %-d %b, %-I:%M%p").replace("AM", "am").replace("PM", "pm")
    if event.get("end_time"):
        end = datetime.fromisoformat(event["end_time"]).astimezone(ADELAIDE)
        text += end.strftime(" – %-I:%M%p").replace("AM", "am").replace("PM", "pm")
    return text


def build_email(events, unsubscribe_url):
    """Simple HTML email in the app's colours. Inline styles because email apps ignore stylesheets."""
    e = html.escape
    rows = "".join(
        f"""
        <tr><td style="padding:14px 16px;background:#ffffff;border:1px solid #e7ddcd;border-radius:16px;">
          <div style="font-size:12px;color:#7a6f64;">{e((ev.get("clubs") or {}).get("name") or "")}</div>
          <a href="{SITE}/events/{ev["id"]}" style="font-size:17px;font-weight:700;color:#2b2622;text-decoration:none;">{e(ev["title"])}</a>
          <div style="font-size:14px;color:#7a6f64;margin-top:4px;">{e(when(ev))}{" · " + e(ev["location"]) if ev.get("location") else ""}</div>
        </td></tr>
        <tr><td style="height:10px;"></td></tr>"""
        for ev in events
    )
    return f"""<!doctype html><html><body style="margin:0;background:#fbf7f0;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#2b2622;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
  <tr><td style="font-size:13px;font-weight:700;letter-spacing:.12em;color:#2f6f62;">WHAT'S ON ADL UNI</td></tr>
  <tr><td style="font-size:26px;font-weight:800;padding:6px 0 4px;">🍕 Free food this week</td></tr>
  <tr><td style="font-size:15px;color:#7a6f64;padding-bottom:18px;">{len(events)} event{"s" if len(events) != 1 else ""} with free food on campus. Get there early, it goes fast.</td></tr>
  {rows}
  <tr><td style="padding:8px 0 24px;"><a href="{SITE}" style="display:inline-block;background:#2f6f62;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:999px;">See everything that's on</a></td></tr>
  <tr><td style="font-size:12px;color:#7a6f64;line-height:1.5;">
    You're getting this because you signed up at whatsonadluni.com.<br>
    What's On Adl Uni is an independent student project, not affiliated with Adelaide University.<br>
    <a href="{unsubscribe_url}" style="color:#7a6f64;">Unsubscribe</a>
  </td></tr>
</table></td></tr></table></body></html>"""


def main():
    parser = argparse.ArgumentParser(description="Send the weekly free food email")
    parser.add_argument("--dry-run", action="store_true", help="save a preview, send nothing")
    args = parser.parse_args()

    db = connect()
    now = datetime.now(ADELAIDE)
    events = this_weeks_free_food(db, now)
    people = active_subscribers(db)
    print(f"{len(events)} free food events this week, {len(people)} subscribers")

    if not events:
        print("No free food this week, so no email (nobody wants an empty one).")
        return

    if args.dry_run:
        preview = Path(__file__).parent / "digest-preview.html"
        preview.write_text(build_email(events, f"{SITE}/unsubscribe?token=example"), encoding="utf-8")
        print(f"Dry run: preview saved to {preview}")
        return

    api_key, sender = os.getenv("RESEND_API_KEY"), os.getenv("DIGEST_FROM")
    if not api_key or not sender:
        raise SystemExit("Missing RESEND_API_KEY or DIGEST_FROM")

    subject = f"🍕 Free food on campus this week ({len(events)})"
    sent = 0
    # Resend takes up to 100 emails per request; each person gets their own unsubscribe link
    for i in range(0, len(people), 100):
        batch = []
        for person in people[i : i + 100]:
            unsub = f"{SITE}/unsubscribe?token={person['token']}"
            batch.append({
                "from": sender,
                "to": [person["email"]],
                "subject": subject,
                "html": build_email(events, unsub),
                "headers": {"List-Unsubscribe": f"<{unsub}>"},
            })
        r = requests.post(RESEND_BATCH_URL, json=batch, headers={"Authorization": f"Bearer {api_key}"}, timeout=30)
        r.raise_for_status()
        sent += len(batch)
    print(f"Sent {sent} emails.")


if __name__ == "__main__":
    main()
