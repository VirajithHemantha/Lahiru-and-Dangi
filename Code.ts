// @ts-nocheck
/**
 * Lahiru & Dangi – Wedding RSVP & Wishes  (Google Apps Script)
 *
 * Setup:
 *  1. Open the Google Sheet → Extensions → Apps Script.
 *  2. Replace everything in Code.gs with this file and save.
 *  3. Select the `setup` function → Run (approve permissions). This creates the
 *     "RSVP" and "Wishes" sheets with formatted headers.
 *  4. Deploy → New deployment → type "Web app"
 *       Execute as: Me   ·   Who has access: Anyone
 *  5. Copy the Web app URL (ends with /exec) into SCRIPT_URL in src/wedding.ts.
 *  After editing this script later: Deploy → Manage deployments → Edit → Version: New version.
 *
 * Sheets are also created automatically (with headers) on the first submission.
 */

const SPREADSHEET_ID = "1aTecc_AB46-WinQgA7EV-MzbXcdHyUKEwSxiEICcgLI";

const SHEETS = {
  rsvp: {
    name: "RSVP",
    headers: ["Timestamp", "Name", "Invited As", "Attendance", "Guests", "Note"],
    widths: [170, 200, 220, 130, 80, 360],
    row: (p) => {
      const guests = parseInt(p.guests, 10);
      const attending = !(guests === 0);
      return [
        new Date(),
        clean_(p.name, 100),
        clean_(p.invitedAs, 150),
        attending ? "Attending" : "Not Attending",
        attending && !isNaN(guests) ? guests : 0,
        clean_(p.message, 500),
      ];
    },
    required: ["name"],
  },
  wish: {
    name: "Wishes",
    headers: ["Timestamp", "Name", "Invited As", "Message"],
    widths: [170, 200, 220, 480],
    row: (p) => [
      new Date(),
      clean_(p.name, 100),
      clean_(p.invitedAs, 150),
      clean_(p.message, 1000),
    ],
    required: ["name", "message"],
  },
};

/* ───────────────────────── Web app entry points ───────────────────────── */

function doPost(e) {
  return handleRequest_(e);
}

function doGet(e) {
  // A plain visit to the /exec URL is a health check; GET with formName also submits.
  if (!e || !e.parameter || !e.parameter.formName) {
    return json_({ result: "ok", message: "Lahiru & Dangi wedding API is running." });
  }
  return handleRequest_(e);
}

/* ───────────────────────── Setup (run once manually) ───────────────────────── */

function setup() {
  const ss = getSpreadsheet_();
  Object.keys(SHEETS).forEach((key) => getOrCreateSheet_(ss, SHEETS[key]));
  Logger.log("Sheets ready: " + Object.keys(SHEETS).map((k) => SHEETS[k].name).join(", "));
}

/* ───────────────────────── Core ───────────────────────── */

function handleRequest_(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (err) {
    return json_({ result: "error", error: "Server busy, please try again." });
  }

  try {
    const params = readParams_(e);
    const config = SHEETS[params.formName];
    if (!config) {
      return json_({ result: "error", error: "Invalid formName" });
    }

    const missing = config.required.filter((f) => !String(params[f] || "").trim());
    if (missing.length) {
      return json_({ result: "error", error: "Missing: " + missing.join(", ") });
    }

    const sheet = getOrCreateSheet_(getSpreadsheet_(), config);
    sheet.appendRow(config.row(params));

    return json_({ result: "success", row: sheet.getLastRow() });
  } catch (error) {
    return json_({ result: "error", error: String(error && error.message ? error.message : error) });
  } finally {
    lock.releaseLock();
  }
}

/** Accepts form-encoded / query parameters, or a JSON body. */
function readParams_(e) {
  const params = Object.assign({}, (e && e.parameter) || {});
  if (e && e.postData && e.postData.type === "application/json") {
    try {
      Object.assign(params, JSON.parse(e.postData.contents));
    } catch (err) {
      // ignore malformed JSON; fall back to parameters
    }
  }
  return params;
}

function getSpreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/** Returns the sheet, creating it and (re)writing a formatted header row if needed. */
function getOrCreateSheet_(ss, config) {
  let sheet = ss.getSheetByName(config.name);
  if (!sheet) {
    sheet = ss.insertSheet(config.name);
  }

  const headers = config.headers;
  const current = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const headersOk = headers.every((h, i) => current[i] === h);

  if (!headersOk) {
    // If row 1 already holds data (not headers), push it down instead of overwriting it.
    const rowHasData = current.some((v) => v !== "" && v !== null);
    const looksLikeHeaders = current.some((v) => headers.indexOf(v) !== -1);
    if (rowHasData && !looksLikeHeaders) {
      sheet.insertRowBefore(1);
    }

    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange
      .setValues([headers])
      .setFontWeight("bold")
      .setFontColor("#FFFFFF")
      .setBackground("#1D4430")
      .setHorizontalAlignment("center")
      .setVerticalAlignment("middle");
    sheet.setFrozenRows(1);
    sheet.setRowHeight(1, 32);
    config.widths.forEach((w, i) => sheet.setColumnWidth(i + 1, w));
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, 1).setNumberFormat("yyyy-mm-dd hh:mm:ss");
    sheet.getRange(2, headers.length, sheet.getMaxRows() - 1, 1).setWrap(true);
  }

  return sheet;
}

/** Trim, cap length, and neutralise spreadsheet formula injection. */
function clean_(value, maxLength) {
  let s = String(value == null ? "" : value).trim().slice(0, maxLength);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
