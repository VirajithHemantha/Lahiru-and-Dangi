# Lahiru & Dangi – Wedding Invitation

Wedding: Thursday, 21 January 2027 · 9:30 AM – 4:30 PM · Poruwa ceremony 10:00 AM
Venue: Kamatha Grand Hotel, Ambalantota

## Development

```bash
npm install
npm run dev
```

- Invitation: `/` or a personalised link such as `/Sanjaya?p=Mr.`
- Link generator: `/admin`
- Wedding details live in `src/wedding.ts`.

## RSVP & wishes (Google Sheets)

1. Open the Google Sheet → Extensions → Apps Script, paste `Code.ts` into `Code.gs`, save.
2. Run `setup` once (creates the `RSVP` and `Wishes` sheets with headers) and approve permissions.
3. Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone.
4. Copy the `/exec` URL into `SCRIPT_URL` in `src/wedding.ts`, then redeploy the site.
