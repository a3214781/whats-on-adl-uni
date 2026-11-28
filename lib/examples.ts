// Example events shown ONLY as a preview while the site is quiet over the holidays.
// They are not in the database, so the scraper never touches them, and they hide themselves:
// - once there are MIN_REAL_EVENTS real upcoming events, or
// - from O'Week onwards.
export const MIN_REAL_EVENTS = 5;
export const PREVIEW_ENDS = Date.parse("2027-02-15T00:00:00+10:30"); // O'Week 2027

export type ExampleEvent = {
  // used in the link: /events/example-1
  key: string;
  club: string;
  title: string;
  location: string;
  campus: string;
  daysFromNow: number;
  startHour: number;
  endHour: number;
  freeFood: boolean;
  description: string;
  idNeeded: boolean;
};

// Made-up clubs on purpose, so nobody thinks these are real
export const EXAMPLES: ExampleEvent[] = [
  { key: "example-1", club: "Pizza Appreciation Society", title: "Welcome Pizza Party", location: "Barr Smith Lawns", campus: "City East", daysFromNow: 2, startHour: 12, endHour: 14, freeFood: true, idNeeded: true, description: "Kick off the semester with free pizza and meet other students. Grab a slice, find your people." },
  { key: "example-2", club: "Late Night Study Crew", title: "Exam Prep Study Session", location: "Library, Level 2", campus: "City East", daysFromNow: 5, startHour: 18, endHour: 20, freeFood: false, idNeeded: false, description: "Quiet group study with tutors floating around to help. Bring your notes and questions." },
  { key: "example-3", club: "Sunset Picnic Club", title: "Picnic & Board Games", location: "Riverbank Lawns", campus: "Off campus", daysFromNow: 9, startHour: 17, endHour: 19, freeFood: true, idNeeded: false, description: "Snacks, board games and a sunset by the river. Everyone welcome, no experience needed." },
];

// Turn "2 days from now at 12:00 (Adelaide)" into a real date, so examples always look upcoming
export function exampleTimes(ex: ExampleEvent, now: number) {
  const day = new Date(now + ex.daysFromNow * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA", { timeZone: "Australia/Adelaide" });
  const at = (h: number) => new Date(`${day}T${String(h).padStart(2, "0")}:00:00+10:30`).toISOString();
  return { start: at(ex.startHour), end: at(ex.endHour) };
}

export const isPreviewOn = (now: number) => now < PREVIEW_ENDS;
export const findExample = (key: string) => EXAMPLES.find((e) => e.key === key);
