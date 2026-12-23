# Barbershop PWA: progress

Last updated: 2026-12-22. **Status: complete.** Not yet tested on a real iPhone.

## Files (all at the top level, no folders, so they're easy to upload from an iPhone)
- `index.html`: the whole app. CSS, the pure logic in `<script id="core">` and the interface in `<script id="app">`.
- `manifest.json`, `sw.js` (`VERSION = 'v1.0.0'`), `icon-180.png`, `icon-192.png`, `icon-512.png`.
- `README-ckb.md`: Kurdish Sorani guide for GitHub Pages, installing on iPhone, testing, backup and updates.
- `tests/test_core.js`: run `node tests/test_core.js index.html`. Not needed on the phone.
- `.claude/launch.json`: local test server on port 8765. Not needed on the phone.

## Verified on 2026-12-22
- Node logic tests all pass:
  - No overlaps across thousands of random bookings with durations of 15, 20, 30, 45 and 60 min.
  - A 10,000 debt with a 4,000 repayment gives 4,000 cash and 6,000 still owed.
  - Export followed by import gives identical data.
  - Also checked: phone number conversion, week starts on Saturday, ICS calendar file, late status, hours past midnight.
- In the browser, driven through the interface:
  - Booking works, and an overlap is rejected with the clashing customer's name.
  - Times offered after a 45-min appointment start at its end (10:45).
  - Debt needs a name.
  - A repayment larger than the debt is rejected.
  - The Accounts figures are correct.
  - The late banner and red status appear.
  - The WhatsApp link uses 964… and the filled-in message.
  - Complete followed by Undo works.
  - Backup round-trip through IndexedDB gives identical data.
  - Data survives a reload.
- With the server stopped, the app opens from the service worker with all data (offline test).
- Updating from v1.0.0 to v1.0.1: the update toast appears, the old cache is deleted, and all data stays.

## Not verifiable here (needs a real iPhone)
- Airplane Mode on iOS, Add to Home Screen, the iOS share sheet for `.json`/`.ics`, and how `.ics` opens in Calendar.

## v1.1.0 redesign (2026-12-22)
- New look: dark iOS style (background #09090B, cards #18181B, inputs #27272A, amber #F59E0B accent), thin borders, softly tinted alert boxes.
- Spacing: cards have 20px padding and 16px radius; buttons and inputs 12px radius. Main content keeps at least 96px clear above the tab bar.
- Tab bar: frosted glass with line icons; the active tab is amber.
- Shorter wording in Settings, the calendar sheet and the import screen.
- `sw.js` is now v1.1.1. Logic is unchanged and the Node tests still pass. A browser smoke test (sale and Undo) passed.
- **Font done:** `Vazirmatn.woff2` (variable weight, 111,152 bytes) comes from github.com/rastikerdar/vazirmatn, master branch, `fonts/webfonts/Vazirmatn[wght].woff2`, under the OFL licence.
  - It's in `FILES` in `sw.js` and in the README, so there are now 7 files to upload.
  - Checked: it loads, covers the Kurdish letters (ڕ ڵ ێ ۆ ە ڤ), and is served offline with the server stopped.
  - If it's ever removed, take it out of `FILES` as well, or the service worker install fails.

## Possible next steps
- Feedback from real use on the iPhone.
- To ship any change: edit the files, bump `VERSION` in `sw.js`, then upload again.

## v1.2.0 — "Rawa Fades" luxury redesign (2026-12-23)
- Brand: title, home-screen name, manifest and header wordmark are now "Rawa Fades". An old stored shopName of دەلاکخانە is shown as Rawa Fades (display only; nothing is rewritten in IndexedDB).
- Splash: #splash (gold scissors + RAWA FADES + سەرتاشخانەی مۆدێرن), fades out at 1.8 s via CSS alone and is removed by JS at 2.4 s; pointer-events:none, so it never blocks taps.
- Palette: bg #0C0C0E, cards #151518 / border #24242A, gold #D4AF37 (hover #E2C15A, text on gold #0A0A0B). Status colours: free = emerald, booked = blue, done = gold, late = amber (the late banner is now amber too), no-show/debt = rose.
- New helpers in the app script: ICONS, svg(), chead() (card header with icon tile), estate() (empty state), avatar(), brandRow().
- Today: stat cards with icons and bigger numbers; legend as pills. Customers/Debts/Expenses: empty states with an action button. Accounts: net-profit hero card, plus Income, Expenses & Debt and Jobs cards. Settings: card headers with icons; backup badge ("هێشتا باکئەپ نەکراوە" in amber).
- sw.js VERSION v1.2.0, APP_VERSION 1.2.0. Node tests pass; UI, walk-in + undo and offline load checked in the browser.
- v1.2.1: icon-180/192/512 redrawn as gold scissors on matte black (generator: scratchpad gold_icons.py, Pillow, 4x supersampled).
- v1.2.2: splash subtitle → "Created by Orange Tech" (#8A8A93, 12px, letter-spacing .14em; "Orange Tech" in #FF6B00).
- sw v1.2.3: Settings footer gets a 'Created by Orange Tech' line (.credit); APP_VERSION deliberately left at 1.2.2 so the footer text is unchanged.
- sw v1.2.4: native <input type=date> replaced by a Kurdish date picker (#dpick, openDP/renderDP/pickDP, ACT dp*, dateField()). Targets: header day, booking bDate, expense eDate. Week starts Saturday; month grid on title tap; values stay YYYY-MM-DD. MONTHS spelling تەمموز. APP_VERSION still 1.2.2 (footer text kept as the user asked). Time inputs (<input type=time>) are still native.
- sw v1.2.5: native <input type=time> replaced by a Kurdish time picker (openTP/renderTP/pickTP, ACT tp*, timeField()) for booking 'یان کاتێکی تر' and Settings open/close times. No native date/time inputs remain.
- sw v1.2.6: weekday headers in the date picker are buttons (ACT dpWd → weekdayInView): same weekday in the selected week (else today's week, else month start) if inside the viewed month, otherwise the nearest such weekday in that month; gold flash 220 ms then applied like a day tap.
- sw v1.2.7: customer delete from list card (trash .icon-btn) and profile (always shown). Custom dialog gained icon/extra options; danger OK button is solid red. Delete removes the customer + their sales, payments and appointments in one commit (10 s undo). Warns with debt amount; notes that cash from those records leaves the accounts.
- sw v1.2.8: undo toast = 5 s (UNDO_MS), gold .tbar progress bar, slide-in/out animations, timers cleared on every new toast, tap or swipe (pointer events) to dismiss early. hideToast(instant) animates by default.
- sw v1.2.9: calendar reminders: calButton() in appointment details, calendar icon on booked Today cards (.slot.has-cal), calendar sheet opens right after saving a booking (openCal(id, saved)), 10/20/30 min chips (calAlarmSet) in the sheet and a new Settings card; .ics SUMMARY has name/service/phone, DESCRIPTION labelled lines. Backup card titled 'باکئەپ (پاراستنی داتاکان)'.
- sw v1.3.0: calendar is one tap — apCal calls calExport(id, true) directly (Share, or download fallback) using S.calAlarm; the calendar sheet (openCal) and the automatic post-save screen were removed. 10/20/30 chips live only in Settings.
- sw v1.3.1: booking form has reminder pills (15 / 30 / 1h / none; ALARMS, -1 = none), preselected from S.calAlarm or the booking's saved 'alarm' field. Save starts the .ics share in the same tap (before the IndexedDB write, for iOS), then marks calAdded. Edit without changes does not re-export. Manual calendar taps use tapAlarm(). Settings chips set the default.

## v1.3.2 — QA audit (2026-12-23)
- Responsive scan of every page/sheet/dialog at 320, 375, 390, 430, 768 and 1280 px: no horizontal overflow or clipped text left. Desktop shows a centred 600 px column.
- Fixes: legend pills wrap; long stat numbers shrink (2-column stats under 360 px); date field text wraps; debt ledger rewritten as stacked rows (the 4-column table overflowed at 320 px); upcoming bookings in the profile wrap; weekday headers 44 px tall; service rows 2-column under 400 px; header/nav/sheets/toast centred with safe areas and 100dvh.
- Keyboard: Escape closes picker → dialog → sheet; Enter/Space on focusable rows; gold focus ring; dialogs focus Cancel.
- Wording: گەڕێنرایەوە; Latin digits (1. 2. 3. / 7 ڕۆژ); "ئایفۆن" → "مۆبایل" (works on Android too); Kurdish backup subtitle; no "دەلاکخانە" left in manifest/README.
- Verified: walk-in cash/debt, repayment limits, accounts totals, WhatsApp link, booking → .ics (TRIGGER -PT15M), backup export/import identical (alarm kept), customer delete from list + profile, 5 s undo toast, offline load from cache dalak-v1.3.2. No console errors.

## v1.3.3 — PIN lock (2026-12-23)
- Optional 4-digit PIN lock for the single owner (no username). Settings → «قوفڵی ئەپ (PIN)»: switch (on = set new PIN twice; off = asks current PIN), «🔒 قوفڵکردنی ئێستا», «گۆڕینی کۆدی PIN» (current → new → confirm).
- Lock screen sits under the splash and is visible as it fades: gold logo + RAWA FADES, 4 glowing dots, round keypad (56–74 px keys, fits 320×568). Unlocks on the 4th correct digit and fades away; wrong PIN = red shake + «کۆدەکە هەڵەیە» (+ vibrate on Android). 5 wrong → 30 s wait (survives reload).
- PC keyboard: 0-9 (also ٠-٩), Backspace/Delete, Escape cancels set-up flows (not the startup lock). App behind the lock is hidden and `inert`.
- Storage: settings.pinLock = { v, salt, hash } with hash = SHA-256("rawa-fades|salt|pin") via Web Crypto (pure-JS fallback in core, tested against Node crypto). localStorage `rf-lock` flag only decides whether to show the lock before IndexedDB opens.
- Backup carries the hash, never the PIN. Restoring keeps this phone's PIN; a phone without a PIN takes the backup's. Forgot PIN: lock screen → restore a backup (replaces all data, removes the PIN).
- sw.js → v1.3.3.

## v1.3.4 — auto-lock (2026-12-23)
- When the PIN is on, the app locks again when it comes back from the background after S.autoLock minutes (default 1; choices: immediately / 1 / 5 / 15 / never). Uses visibilitychange + pagehide/pageshow; open sheets and pickers are closed first, and a half-done PIN change is replaced by the unlock screen.
- Settings → «قوفڵی ئەپ (PIN)» has the delay select (shown only while the PIN is on). Stored in settings (so it is in backups); invalid values fall back to 1.
- sw.js → v1.3.4.
