/**
 * Single source of truth for the wedding details and guest personalisation.
 * Both the invitation (App.tsx) and the admin link generator (Admin.tsx) read from here.
 */

export const WEDDING = {
  groomName: "Lahiru",
  brideName: "Dangi",
  monogram: "L & D",

  groomParents: { father: "Mr. Sunil", mother: "Mrs. Dayawathi" },
  brideParents: { father: "Mr. Thilakarathne", mother: "Mrs. Priyalatha" },

  dateDisplay: "2027.01.21",
  dayOfWeek: "THURSDAY",
  startTime: "09:30 AM",
  endTime: "04:30 PM",
  poruwaTime: "10:00 AM",
  /** Countdown runs to the start of the celebration (Sri Lanka time, UTC+5:30). */
  countdownTarget: "2027-01-21T09:30:00+05:30",

  venueName: "Kamatha Grand Hotel",
  venueCity: "Ambalantota",
  mapsQuery: "Kamatha Grand Hotel Ambalantota",
} as const;

/**
 * Google Apps Script Web App URL (Deploy → New deployment → Web app → copy the /exec URL).
 * Paste it here after deploying Code.ts; RSVP and wishes are written to the Google Sheet.
 */
export const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxH47e7djkF-mjOTrhKp7EecD9JrDkFFOIzHpteRJHoglqeUd67RyEDsU0SQnFHIf68XA/exec";

export const PREFIXES = ["Mr.", "Mrs.", "Miss", "Mr. & Mrs.", "Family", "Dear"] as const;
export type Prefix = (typeof PREFIXES)[number];

/** Collapse repeated whitespace and trim. */
export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

/**
 * Combine prefix + guest name into the name shown to the guest.
 * "Dear" is a message-style option: it adds nothing to the display name, because
 * the greeting itself already starts with "Dear".
 */
export function buildDisplayName(prefix: string | null | undefined, name: string): string {
  const guest = cleanName(name);
  if (!guest) return "";
  switch (prefix) {
    case "Family":
      return `${guest} and Family`;
    case "Dear":
    case "":
    case null:
    case undefined:
      return guest;
    default:
      return `${prefix} ${guest}`;
  }
}

/** "Dear {displayName} ❤️" – "Dear" is added here and nowhere else. */
export function buildGreeting(displayName: string): string {
  return `Dear ${displayName} ❤️`;
}

/**
 * Personalised link: {baseURL}/{guestName}. The prefix travels as ?p= so the invitation
 * can show e.g. "Mr. Sanjaya"; it is left out for "Dear", whose display name is the plain name.
 */
export function buildInviteLink(baseUrl: string, prefix: string, name: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  const link = `${base}/${encodeURIComponent(cleanName(name))}`;
  return prefix && prefix !== "Dear" ? `${link}?p=${encodeURIComponent(prefix)}` : link;
}

export function buildInviteMessage(displayName: string, link: string): string {
  return `${buildGreeting(displayName)}

With joyful hearts, we warmly invite you to celebrate one of the most special days of our lives as we begin our journey together.

Please view our wedding invitation and all the event details through the link below 🌐:

${link}

Your presence would truly mean the world to us, and we would be honored to celebrate this beautiful moment together.

With love,
❤️ ${WEDDING.groomName} & ${WEDDING.brideName}`;
}

const RESERVED_PATHS = new Set(["admin", "index.html"]);

/**
 * Read the guest from the current URL. Supports the new /{guestName}?p={prefix} links
 * and the older ?p={prefix}&n={name} links.
 */
export function readGuestFromUrl(): { name: string; prefix: string | null; displayName: string } | null {
  const params = new URLSearchParams(window.location.search);
  const prefix = params.get("p");

  let name = params.get("n") ?? "";
  if (!name) {
    const segment = window.location.pathname.replace(/^\/+|\/+$/g, "");
    if (segment && !segment.includes("/") && !RESERVED_PATHS.has(segment.toLowerCase())) {
      try {
        name = decodeURIComponent(segment);
      } catch {
        name = "";
      }
    }
  }

  name = cleanName(name);
  if (!name) return null;
  const validPrefix = prefix && (PREFIXES as readonly string[]).includes(prefix) ? prefix : null;
  return { name, prefix: validPrefix, displayName: buildDisplayName(validPrefix, name) };
}
