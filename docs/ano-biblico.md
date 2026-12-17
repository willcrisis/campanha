# Ano Bíblico (annual reading plan): design and findings

**Status:** design agreed with the owner on 2026-12-17. Built and tested on both platforms, merged into `master` for version 3.4.0. Not yet released.
**Started:** 2026-12-17

## Why

People at the church follow the "Ano Bíblico" on a printed sheet, and many fall behind. The app should show the day's reading next to the Praise Campaign and make it easy to catch up on missed days.

- **Target:** in people's hands by 1 January 2027, when the plan restarts at Genesis 1.
- **Source:** two photos of the plan printed by Igreja O Monte da Santidade do Senhor, transcribed at the end of this document.
- **Prototype:** https://claude.ai/artifact/Akcq3eLh54GbECom8Z7QQ9 (private to the owner; sample data, "today" fixed at 17 December 2026).

## Decided with the owner

- References only, no Bible text, to avoid copyright issues.
- The day's reading appears after the campaign verses.
- **The plan is optional.** Until someone starts it, the card shows the day's readings with an "Iniciar ano bíblico" button in place of "Marcar como lido", and nothing counts as missed.
- When starting, people choose "Começar hoje" or "Acompanhar desde janeiro". Starting today leaves earlier days uncounted, but they can still be checked.
- Catching up happens on a separate screen with the whole sheet, one month at a time.
- **Each year is started separately.** On 1 January the card goes back to "Iniciar ano bíblico" instead of continuing on its own.
- **Past years can be browsed**, for every year the person started.
- **More than one reading per year.** Some people finish around June and restart as if it were January. After the 365th day is checked, the app offers "Começar nova leitura", which opens a clean sheet and keeps the finished one.
- **Pace:** the first reading of the year follows the calendar and counts unchecked days as "atraso". From the second on, people go at their own pace: "Hoje" shows the next unread reading and nothing counts as missed.
- The misprint corrections listed below are confirmed (2026-12-17).
- Version 3.3.0 is live in both stores (2026-12-17).
- The plan is stored as one file per language, so a new language means adding a file and registering it, without editing the existing files.

## Choices made while designing

Shown to the owner on 2026-12-17, except the ones marked new, which follow from the yearly start and past years.

- One check per day covers both readings, as on paper.
- "Hoje" and the sheet share the same marks.
- New: on 1 January the start button starts the plan directly, because both starting options mean the same that day.
- New: the sheet's title becomes a year menu once there is a past year to show. A past year shows how many days were read and never says "atraso". Its days can still be checked, so someone can finish December's readings in January.
- New: the menu lists the current year plus every reading with a start or any marks, so stopping a plan does not hide what was read. When a year has more than one, each is named ("2027 · 2ª leitura").
- New: in a second reading, marking a day on "Hoje" brings up the next one at once, with a "Desfazer" link in case of a mistaken tap.
- New: a second reading left unfinished on 31 December stays in the menu. 1 January asks everyone to start again.
- Days ahead can be checked.
- Before starting, the sheet can be browsed. Tapping a day opens the start dialog.
- Once started, the sheet has a "Mudar início" action that reopens the start dialog, with an extra option to stop the plan. Marks are kept. Without this, a wrong choice or giving up would leave a growing missed count with no way out. Not in the prototype.
- 29 February has no reading. "Hoje" says so and offers missed days, if any.
- Book names are written in full everywhere ("1 Crônicas"), matching the campaign's scripture sections.
- The English name is "Annual Bible Reading".

## Not in this version

- Changes to the daily notification or the shared text.
- Syncing marks between devices. The app has no accounts, so marks are lost if the app is uninstalled.
- Links to Bible text or other apps.

## Approaches considered

| Approach | Trade-off | Result |
| --- | --- | --- |
| One shared list with translated book names | Corrections made once, but needs code to turn references into each language | Not chosen |
| One list per language | 365 days repeated per language, but new languages leave existing data and code alone, and it matches the campaign data | **Chosen by the owner** |
| Inside the campaign's data and `DataContext` | Ties a calendar plan to the 49-day cycle and puts the campaign at risk | Ruled out |

## Screens

**Card on "Hoje"**, after the verses and before the copyright line:

- Title, date and the two readings.
- Not started: "Iniciar ano bíblico", which opens the start dialog.
- Started: "Marcar como lido", which becomes "✓ Lido" and can be undone.
- Below: the missed count when started ("3 dias em atraso" or "Leitura em dia"), and "Ver o ano todo".

It appears only on "Hoje", not on the day pages opened from search, because those have no calendar date.

**Sheet** ("Ano Bíblico"):

- The year sits below the title, beside the text-size buttons. When there is more than one reading, tapping it opens a list in the page.
- Opens on the current month at today's row. Arrows change the month.
- Top: missed count, total read, and a button that jumps to the oldest missed day ("Ir para 3 de nov").
- Each row is one large button: check box, day, weekday and both readings. Missed days and today are labelled in words, not only by colour.

## How it works

- **Plan files:** `assets/data/ano-biblico.pt-br.json` and `assets/data/ano-biblico.en-us.json`. Each is 12 months of days, each day `[Old Testament, New Testament]`, using the corrected readings. They are registered in the per-language objects in `I18nContext`.
- **Saved data:** one AsyncStorage record, a list of readings, each `{ year, round, startedOn: "yyyy-MM-dd" or null, read: ["MM-dd", ...] }`. The current reading is the highest round of the current year, if it has a start. "Desde janeiro" saves 1 January. A new year needs no reset code, and past readings stay available. Stopping clears `startedOn` and keeps the marks.
- **Missed days:** only for round 1 of the current year: dates before today and on or after the start that have a reading and are not in `read`. Use local dates, never UTC.
- **New provider**, inside `I18nProvider`, holding the saved record and today's date. It refreshes the date when the app returns to the foreground, because the sheet does not use `DataContext` and would otherwise keep showing yesterday as today.
- **Dialogs and menus** from react-native-paper render outside the app's own contexts, so they must be given the text size and callbacks instead of reading them inside.
- **Loading:** show no buttons until the saved record has been read. Otherwise an early tap could overwrite saved marks.
- **Screen route:** `app/ano-biblico.tsx` rendering `pages/annualPlan.tsx`.
- **Card placement:** `FullDay` accepts optional content to show before the copyright line, and only the home page passes the card.
- Text goes through `InputLabel` and the translation files, including the dialog.

## Checks before release

- A Jest test that each language file has the right number of days in every month, and that missed days are right for: not started, started today, started in January, a new year (not started, with last year still listed) and 29 February.
- The same continuity check used on the transcription, run on both plan files.
- On a device: marks survive closing the app, returning from the background keeps the marks and does not flash "Iniciar", largest text size, both languages.

## Release

- Version 3.4.0, a store release together with Expo SDK 58 (owner's decision, 2026-12-17). It replaces the earlier plan of an over-the-air update to 3.3.0.
- The `ano-biblico` branch still works as an over-the-air update to 3.3.0, if the store release cannot arrive by 1 January. `expo-58` builds on it.
- The news is in the 3.4.0 "what's new" entry in both languages.

## Findings: the printed plan

- 365 dated entries, 1 January to 31 December. Each has one Old Testament and one New Testament reading, and a single checkbox for the day.
- There is no entry for 29 February. The next leap year is 2028.
- Two readings span more than one book: 12-21 (Am 5 a Ob 1) and 12-27 (Sf 1 a Ag 2).
- Some readings name a whole book with no chapter: Fm, II Jo, III Jo, Jd.
- The transcription was checked by script. After the corrections below, each testament runs from start to finish with no gaps or overlaps.

### Misprints and corrections (confirmed 2026-12-17)

| Date | Printed | Corrected | Reason |
| --- | --- | --- | --- |
| 02-15 | Mc 1:21:45 | Mc 1:21-45 | colon instead of hyphen |
| 03-16 | Dt 7 e 9:21 | Dt 7 a 9:21 | "e" instead of "a" |
| 04-09 | Jz 3:7 4 | Jz 3:7 a 4 | missing "a" |
| 04-19 | Rt: 1 a 2 | Rt 1 a 2 | stray colon |
| 04-21 | Lc 19:43 a 20:18 | Lc 19:47 a 20:18 | verses 43-46 would repeat the previous day (19:29-46) |
| 04-29 | Lc 24:23-53 | Lc 24:13-53 | verses 13-22 would never be read (previous day ends at 24:12) |
| 05-01 | Jc 1:35-51 | Jo 1:35-51 | "Jc" for João |
| 07-30 | Rm :18-39 | Rm 8:18-39 | chapter number missing |
| 07-31 | Rm :9:1-18 | Rm 9:1-18 | stray colon |
| 10-19 | II Tm 1-2:2 | II Tm 1 a 2:2 | hyphen instead of "a" |
| 10-21 | Jr 16 A 17 | Jr 16 a 17 | capital "A" |
| 10-24 | Jr 23: 24 | Jr 23 a 24 | colon instead of "a" |
| 10-26 | Jr 26:20 a 26 | Jr 26:20 a 28 | range runs backwards; next day is Jr 29, so 27-28 would be skipped |
| 12-02 | I Jó 27-17 | I Jo 2:7-17 | missing colon |
| 12-05 | I Jó 31: 11:24 | I Jo 3:11-24 | "31: 11:24" for 3:11-24 |

Also, 05-02 to 05-31 and 12-01 to 12-09 print "Jó" (Job) where João (John) is meant: "Jo", "I Jo", "II Jo", "III Jo".
On 12-19 the reading "Jl 1 a 3" is printed over the checkbox. It reads as Joel 1-3, which fits the sequence.

## Findings: the app

- The campaign runs on a 49-day cycle from `BASE_DATE`; this plan follows calendar dates. They need separate date lookups.
- `components/FullDay.tsx` renders both today's page and the `/week-day` pages opened from search. Those pages have no calendar date, so a section placed inside `FullDay` unconditionally would also appear there.
- `hooks/usePersistedState.ts` must not be given an updater function: it saves `JSON.stringify(fn)`, which is `undefined`, so the value is not stored properly. Pass the new value directly or fix the hook before storing check marks with it.
- Returning to the foreground does not rebuild the screens. `DataContextProvider` sets `loaded` to false and back to true, but React applies both together (checked with the installed React 19.2). People can switch to a Bible app and come back to the same place.
- react-native-paper's `Portal` passes on only its own theme and settings. Text inside `WhatsNewDialog` therefore ignores the user's text size. This is an existing bug.
- react-native-paper 5.14.5 places dialogs and menus wrongly on phones with React Native 0.86, which removed `StyleSheet.absoluteFillObject`. Released version 3.3.0 has this problem in the "what's new" window. 5.15.5 fixes it. The web version never showed it, so check dialogs on a phone.
- "Today" is recalculated only on launch and when the app returns to the foreground.
- The app has no account or backend, so check marks would live on one device only.
- The daily notification text is hard-coded in Portuguese and mentions only the campaign.
- The app supports Portuguese and English, so book names need both languages.
- `runtimeVersion` uses the `appVersion` policy: an over-the-air update reaches only installs with the same app version. Bumping the version means a store release.
- The feature needs no new native modules, so it can ship as an over-the-air update to installs on 3.3.0 (the current package.json version), with no store review. 3.3.0 is live in both stores.
- CLAUDE.md is out of date: it says Expo SDK 54 / React Native 0.81, but package.json has SDK 57 / React Native 0.86.

## Transcription (as printed, misprints included)

Dates are month-day.

| Date | Old Testament | New Testament |
| --- | --- | --- |
| 01-01 | Gn 1 a 2 | Mt 1 |
| 01-02 | Gn 3 a 5 | Mt 2 |
| 01-03 | Gn 6 a 8 | Mt 3 |
| 01-04 | Gn 9 a 11:9 | Mt 4 |
| 01-05 | Gn 11:10 a 13 | Mt 5:1-20 |
| 01-06 | Gn 14 a 16 | Mt 5:21-48 |
| 01-07 | Gn 17 a 18 | Mt 6 |
| 01-08 | Gn 19 a 20 | Mt 7 |
| 01-09 | Gn 21 a 23 | Mt 8:1-17 |
| 01-10 | Gn 24 | Mt 8:18-34 |
| 01-11 | Gn 25 a 26 | Mt 9:1-17 |
| 01-12 | Gn 27 a 28 | Mt 9:18-34 |
| 01-13 | Gn 29 a 30 | Mt 9:35 a 10 |
| 01-14 | Gn 31 a 32:12 | Mt 11 |
| 01-15 | Gn 32:13 a 34 | Mt 12:1-21 |
| 01-16 | Gn 35 a 36 | Mt 12:22-50 |
| 01-17 | Gn 37 a 38 | Mt 13:1-30 |
| 01-18 | Gn 39 a 41:24 | Mt 13:31-58 |
| 01-19 | Gn 41:25 a 42 | Mt 14 |
| 01-20 | Gn 43 a 44 | Mt 15 |
| 01-21 | Gn 45 a 46 | Mt 16 |
| 01-22 | Gn 47 a 48 | Mt 17 |
| 01-23 | Gn 49 a 50 | Mt 18:1-20 |
| 01-24 | Ex 1 a 3 | Mt 18:21-35 |
| 01-25 | Ex 4 a 6:13 | Mt 19:1-15 |
| 01-26 | Ex 6:14 a 8:19 | Mt 19:16-30 |
| 01-27 | Ex 8:20 a 9 | Mt 20:1-16 |
| 01-28 | Ex 10 a 11 | Mt 20:17-34 |
| 01-29 | Ex 12 a 13:16 | Mt 21:1-22 |
| 01-30 | Ex 13:17 a 15:21 | Mt 21:23-46 |
| 01-31 | Ex 15:22 a 18 | Mt 22:1-22 |
| 02-01 | Ex 19 a 21:25 | Mt 22:23-46 |
| 02-02 | Ex 21:26 a 23 | Mt 23:1-22 |
| 02-03 | Ex 24 a 26:25 | Mt 23:23-39 |
| 02-04 | Ex 26:26 a 28:35 | Mt 24:1-28 |
| 02-05 | Ex 28:36 a 29 | Mt 24:29-51 |
| 02-06 | Ex 30 a 31 | Mt 25:1-30 |
| 02-07 | Ex 32 a 33 | Mt 25:31-46 |
| 02-08 | Ex 34 a 36:7 | Mt 26:1-30 |
| 02-09 | Ex 36:8 a 38:20 | Mt 26:31-56 |
| 02-10 | Ex 38:21 a 40 | Mt 26:57-75 |
| 02-11 | Lv 1 a 3 | Mt 27:1-26 |
| 02-12 | Lv 4 a 6:7 | Mt 27:27-61 |
| 02-13 | Lv 6:8 a 7 | Mt 27:62 a 28:20 |
| 02-14 | Lv 8 a 10 | Mc 1:1-20 |
| 02-15 | Lv 11 a 12 | Mc 1:21:45 |
| 02-16 | Lv 13 | Mc 2 |
| 02-17 | Lv 14 | Mc 3 |
| 02-18 | Lv 15 a 16 | Mc 4:1-20 |
| 02-19 | Lv 17 a 19:14 | Mc 4:21-41 |
| 02-20 | Lv 19:15 a 20 | Mc 5:1-20 |
| 02-21 | Lv 21 a 22 | Mc 5:21-43 |
| 02-22 | Lv 23 a 24 | Mc 6:1-29 |
| 02-23 | Lv 25 a 26:13 | Mc 6:30-56 |
| 02-24 | Lv 26:14 a 27 | Mc 7:1-30 |
| 02-25 | Nm 1 a 2 | Mc 7:31 a 8:26 |
| 02-26 | Nm 3 a 4 | Mc 8:27 a 9:8 |
| 02-27 | Nm 5 a 6 | Mc 9:9-32 |
| 02-28 | Nm 7 a 10:10 | Mc 9:33-50 |
| 03-01 | Nm 10:11 a 12 | Mc 10 |
| 03-02 | Nm 13 a 14 | Mc 11 |
| 03-03 | Nm 15 a 16 | Mc 12:1-17 |
| 03-04 | Nm 17 a 19 | Mc 12:18-44 |
| 03-05 | Nm 20 a 21 | Mc 13 |
| 03-06 | Nm 22 a 23 | Mc 14:1-26 |
| 03-07 | Nm 24 a 26:14 | Mc 14:27-52 |
| 03-08 | Nm 26:15 a 27 | Mc 14:53-72 |
| 03-09 | Nm 28 a 29 | Mc 15:1-20 |
| 03-10 | Nm 30 a 31 | Mc 15:21-47 |
| 03-11 | Nm 32 a 33:49 | Mc 16 |
| 03-12 | Nm 33:50 a 36 | Lc 1:1-23 |
| 03-13 | Dt 1 a 2 | Lc 1:24-56 |
| 03-14 | Dt 3 a 4:43 | Lc 1:57-80 |
| 03-15 | Dt 4:44 a 6 | Lc 2:1-20 |
| 03-16 | Dt 7 e 9:21 | Lc 2:21-52 |
| 03-17 | Dt 9:22 a 11 | Lc 3:1-22 |
| 03-18 | Dt 12 a 13 | Lc 3:23-38 |
| 03-19 | Dt 14 a 16 | Lc 4:1-13 |
| 03-20 | Dt 17 a 20 | Lc 4:14-30 |
| 03-21 | Dt 21 a 23 | Lc 4:31-44 |
| 03-22 | Dt 24 a 26 | Lc 5:1-16 |
| 03-23 | Dt 27 a 28 | Lc 5:17-39 |
| 03-24 | Dt 29 a 31:13 | Lc 6:1-11 |
| 03-25 | Dt 31:14 a 32:47 | Lc 6:12-49 |
| 03-26 | Dt 32:48 a 34 | Lc 7:1-23 |
| 03-27 | Js 1 a 2 | Lc 7:24-50 |
| 03-28 | Js 3 a 4 | Lc 8:1-25 |
| 03-29 | Js 5 a 7:9 | Lc 8:26-56 |
| 03-30 | Js 7:10 a 8 | Lc 9:1-17 |
| 03-31 | Js 9 a 10 | Lc 9:18-36 |
| 04-01 | Js 11 a 12 | Lc 9:37-62 |
| 04-02 | Js 13 a 14 | Lc 10:1-20 |
| 04-03 | Js 15 a 17 | Lc 10:21-37 |
| 04-04 | Js 18 a 19 | Lc 10:38 a 11:13 |
| 04-05 | Js 20 a 21 | Lc 11:14-32 |
| 04-06 | Js 22 | Lc 11:33-54 |
| 04-07 | Js 23 a 24 | Lc 12:1-21 |
| 04-08 | Jz 1 a 3:6 | Lc 12:22-40 |
| 04-09 | Jz 3:7 4 | Lc 12:41-59 |
| 04-10 | Jz 5 a 6 | Lc 13:1-21 |
| 04-11 | Jz 7 a 8 | Lc 13:22-35 |
| 04-12 | Jz 9 a 10:5 | Lc 14 |
| 04-13 | Jz 10:6 a 12 | Lc 15 |
| 04-14 | Jz 13 a 15:8 | Lc 16:1-18 |
| 04-15 | Jz 15:9 a 16 | Lc 16:19 a 17:10 |
| 04-16 | Jz 17 a 18 | Lc 17:11-37 |
| 04-17 | Jz 19 a 20:18 | Lc 18:1-18 |
| 04-18 | Jz 20:19 a 21 | Lc 18:19-43 |
| 04-19 | Rt: 1 a 2 | Lc 19:1-28 |
| 04-20 | Rt 3 a 4 | Lc 19:29-46 |
| 04-21 | I Sm 1 a 2:26 | Lc 19:43 a 20:18 |
| 04-22 | I Sm 2:27 a 4 | Lc 20:19-47 |
| 04-23 | I Sm 5 a 7 | Lc 21 |
| 04-24 | I Sm 8 a 10 | Lc 22:1-38 |
| 04-25 | I Sm 11 a 13 | Lc 22:39-71 |
| 04-26 | I Sm 14 a 15 | Lc 23:1-32 |
| 04-27 | I Sm 16 a 17 | Lc 23:33-56 |
| 04-28 | I Sm 18 a 20 | Lc 24:1-12 |
| 04-29 | I Sm 21 a 23 | Lc 24:23-53 |
| 04-30 | I Sm 24 a 26 | Jo 1:1-34 |
| 05-01 | I Sm 27 a 31 | Jc 1:35-51 |
| 05-02 | II Sm 1 a 2 | Jó 2:1-25 |
| 05-03 | II Sm 3 a 4 | Jó 3:1-36 |
| 05-04 | II Sm 5 a 7 | Jó 4:1-26 |
| 05-05 | II Sm 8 a 10 | Jó 4:27-54 |
| 05-06 | II Sm 11 a 12 | Jó 5:1-18 |
| 05-07 | II Sm 13 a 14:20 | Jó 5:19-47 |
| 05-08 | II Sm 14:21 a 16:14 | Jó 6:1-21 |
| 05-09 | II Sm 16:15 a 17 | Jó 6:22-71 |
| 05-10 | II Sm 18 a 19:8 | Jó 7:1-24 |
| 05-11 | II Sm 19:9 a 20:10 | Jó 7:25-52 |
| 05-12 | II Sm 20:11 a 21 | Jó 8:1-30 |
| 05-13 | II Sm 22 a 23:8 | Jó 8:31-59 |
| 05-14 | II Sm 23:9 a 24 | Jó 9 |
| 05-15 | I Rs 1 | Jó 10:1-18 |
| 05-16 | I Rs 2 | Jó 10:19-42 |
| 05-17 | I Rs 3 a 4 | Jó 11:1-16 |
| 05-18 | I Rs 5 a 6 | Jó 11:17-57 |
| 05-19 | I Rs 7 | Jó 12:1-19 |
| 05-20 | I Rs 8 | Jó 12:20-50 |
| 05-21 | I Rs 9 a 10 | Jó 13:1-20 |
| 05-22 | I Rs 11 | Jó 13:21-38 |
| 05-23 | I Rs 12 a 13:19 | Jó 14 |
| 05-24 | I Rs 13:20 a 14 | Jó 15 |
| 05-25 | I Rs 15 a 16 | Jó 16 |
| 05-26 | I Rs 17 a 18:24 | Jó 17 |
| 05-27 | I Rs 18:25 a 19 | Jó 18:1-17 |
| 05-28 | I Rs 20 a 21 | Jó 18:18 a 19:16 |
| 05-29 | I Rs 22 | Jó 19:17-42 |
| 05-30 | II Rs 1 a 2:18 | Jó 20 |
| 05-31 | II Rs 2:19 a 4:25 | Jó 21 |
| 06-01 | II Rs 4:26 a 6:13 | At 1:1-14 |
| 06-02 | II Rs 6:14 a 8 | At 1:15-26 |
| 06-03 | II Rs 9 a 10 | At 2:1-13 |
| 06-04 | II Rs 11 a 12 | At 2:14-47 |
| 06-05 | II Rs 13 a 15:12 | At 3 |
| 06-06 | II Rs 15:13 a 17 | At 4:1-12 |
| 06-07 | II Rs 18 a 19:7 | At 4:13-31 |
| 06-08 | II Rs 19:8 a 20 | At 4:32 a 5:11 |
| 06-09 | II Rs 21 a 23:30 | At 5:12-32 |
| 06-10 | II Rs 23:31 a 25 | At 5:33-42 |
| 06-11 | I Cr 1 a 2:17 | At 6 |
| 06-12 | I Cr 2:18 a 3 | At 7:1-19 |
| 06-13 | I Cr 4 a 5 | At 7:20-40 |
| 06-14 | I Cr 6 | At 7:41 a 8:3 |
| 06-15 | I Cr 7 a 8 | At 8:4-25 |
| 06-16 | I Cr 9 | At 8:26-40 |
| 06-17 | I Cr 10 a 12 | At 9:1-30 |
| 06-18 | I Cr 13 a 15 | At 9:31-43 |
| 06-19 | I Cr 16 a 17 | At 10:1-23 |
| 06-20 | I Cr 18 a 21 | At 10:24-48 |
| 06-21 | I Cr 22 a 24 | At 11:1-18 |
| 06-22 | I Cr 25 a 27 | At 11:19-30 |
| 06-23 | I Cr 28 a 29 | At 12 |
| 06-24 | II Cr 1 a 5:1 | At 13:1-15 |
| 06-25 | II Cr 5:2 a 7 | At 13:16-41 |
| 06-26 | II Cr 8 a 9 | At 13:42 a 14:7 |
| 06-27 | II Cr 10 a 12 | At 14:8-28 |
| 06-28 | II Cr 13 a 16 | At 15:1-35 |
| 06-29 | II Cr 17 a 19 | At 15:36 a 16:15 |
| 06-30 | II Cr 20 a 21 | At 16:16-40 |
| 07-01 | II Cr 22 a 23 | At 17 |
| 07-02 | II Cr 24 a 25 | At 18:1-22 |
| 07-03 | II Cr 26 a 28 | At 18:23 a 19:20 |
| 07-04 | II Cr 29 a 30 | At 19:21-41 |
| 07-05 | II Cr 31 a 32 | At 20:1-16 |
| 07-06 | II Cr 33 a 34 | At 20:17-38 |
| 07-07 | II Cr 35 a 36 | At 21:1-16 |
| 07-08 | Ed 1 a 2 | At 21:17-40 |
| 07-09 | Ed 3 a 4 | At 22 |
| 07-10 | Ed 5 a 6 | At 23:1-11 |
| 07-11 | Ed 7 a 8 | At 23:12-30 |
| 07-12 | Ed 9 a 10 | At 23:31 a 24:9 |
| 07-13 | Ne 1 a 3 | At 24:10-27 |
| 07-14 | Ne 4 a 6 | At 25 |
| 07-15 | Ne 7 a 8 | At 26 |
| 07-16 | Ne 9 a 10 | At 27:1-26 |
| 07-17 | Ne 11 a 12:26 | At 27:27-44 |
| 07-18 | Ne 12:27 a 13 | At 28:1-15 |
| 07-19 | Et 1 a 2 | At 28:16-31 |
| 07-20 | Et 3 a 5 | Rm 1:1-17 |
| 07-21 | Et 6 a 10 | Rm 1:18-32 |
| 07-22 | Jó 1 a 3 | Rm 2:1-16 |
| 07-23 | Jó 4 a 7 | Rm 2:17-29 |
| 07-24 | Jó 8 a 10 | Rm 3:1-20 |
| 07-25 | Jó 11 a 14 | Rm 3:21 a 4 |
| 07-26 | Jó 15 a 17 | Rm 5 |
| 07-27 | Jó 18 a 20 | Rm 6 |
| 07-28 | Jó 21 a 24 | Rm 7 |
| 07-29 | Jó 25 a 29 | Rm 8:1-17 |
| 07-30 | Jó 30 a 31 | Rm :18-39 |
| 07-31 | Jó 32 a 34 | Rm :9:1-18 |
| 08-01 | Jó 35 a 37 | Rm 9:19-33 |
| 08-02 | Jó 38 a 40 | Rm 10 |
| 08-03 | Jó 41 a 42 | Rm 11:1-12 |
| 08-04 | Sl 1 a 6 | Rm 11:13-36 |
| 08-05 | Sl 7 a 10 | Rm 12 |
| 08-06 | Sl 11 a 17 | Rm 13 |
| 08-07 | Sl 18 a 20 | Rm 14 |
| 08-08 | Sl 21 a 25 | Rm 15:1-13 |
| 08-09 | Sl 26 a 30 | Rm 15:14-33 |
| 08-10 | Sl 31 a 33 | Rm 16 |
| 08-11 | Sl 34 a 36 | I Co 1:1-9 |
| 08-12 | Sl 37 a 38 | I Co 1:10-31 |
| 08-13 | Sl 39 a 41 | I Co 2 |
| 08-14 | Sl 42 a 45 | I Co 3 |
| 08-15 | Sl 46 a 49 | I Co 4 |
| 08-16 | Sl 50 a 52 | I Co 5 |
| 08-17 | Sl 53 a 58 | I Co 6 |
| 08-18 | Sl 59 a 64 | I Co 7:1-24 |
| 08-19 | Sl 65 a 68 | I Co 7:25-40 |
| 08-20 | Sl 69 a 72 | I Co 8 |
| 08-21 | Sl 73 a 77 | I Co 9 |
| 08-22 | Sl 78 a 79 | I Co 10:1 a 11:1 |
| 08-23 | Sl 80 a 85 | I Co 11:2-34 |
| 08-24 | Sl 86 a 89 | I Co 12:1-30 |
| 08-25 | Sl 90 a 97 | I Co 12:31 a 13 |
| 08-26 | Sl 98 a 102 | I Co 14 |
| 08-27 | Sl 103 a 106 | I Co 15:1-28 |
| 08-28 | Sl 107 a 110 | I Co 15:29-58 |
| 08-29 | Sl 111 a 118 | I Co 16 |
| 08-30 | Sl 119:1-88 | II Co 1 a 2:11 |
| 08-31 | Sl 119:89-176 | II Co 2:12 a 3 |
| 09-01 | Sl 120 a 131 | II Co 4 a 5:8 |
| 09-02 | Sl 132 a 134 | II Co 5:9-19 |
| 09-03 | Sl 135 a 139 | II Co 5:20 a 6 |
| 09-04 | Sl 140 a 144 | II Co 7 |
| 09-05 | Sl 145 a 150 | II Co 8 |
| 09-06 | Pv 1 a 3 | II Co 9 |
| 09-07 | Pv 4 a 6 | II Co 10 |
| 09-08 | Pv 7 a 9 | II Co 11 |
| 09-09 | Pv 10 a 12 | II Co 12 |
| 09-10 | Pv 13 a 15 | II Co 13 |
| 09-11 | Pv 16 a 18 | Gl 1:1-17 |
| 09-12 | Pv 19 a 22:16 | Gl 1:18 a 2 |
| 09-13 | Pv 22:17 a 24 | Gl 3 |
| 09-14 | Pv 25 a 29 | Gl 4 a 5:1 |
| 09-15 | Pv 30 a 31 | Gl 5:2-15 |
| 09-16 | Ec 1 a 5:9 | Gl 5:16 a 6 |
| 09-17 | Ec 5:10 a 7:22 | Ef 1 |
| 09-18 | Ec 7:23 a 12 | Ef 2 |
| 09-19 | Ct 1 a 4 | Ef 3 |
| 09-20 | Ct 5 a 8 | Ef 4 |
| 09-21 | Is 1 a 3 | Ef 5 |
| 09-22 | Is 4 a 6 | Ef 6 |
| 09-23 | Is 7 a 9:7 | Fp 1:1-11 |
| 09-24 | Is 9:8 a 10 | Fp 1:12-30 |
| 09-25 | Is 11 a 16 | Fp 2:1-18 |
| 09-26 | Is 17 a 20 | Fp 2:19-30 |
| 09-27 | Is 21 a 23 | Fp 3 |
| 09-28 | Is 24 a 26 | Fp 4 |
| 09-29 | Is 27 a 29 | Cl 1:1-14 |
| 09-30 | Is 30 a 31 | Cl 1:15-29 |
| 10-01 | Is 32 a 33 | Cl 2:1-15 |
| 10-02 | Is 34 a 36 | Cl 2:16 a 3:4 |
| 10-03 | Is 37 a 38 | Cl 3:5 a 4:6 |
| 10-04 | Is 39 a 40 | Cl 4:7-18 |
| 10-05 | Is 41 a 42 | I Ts 1 |
| 10-06 | Is 43 a 44 | I Ts 2 |
| 10-07 | Is 45 a 47 | I Ts 3 |
| 10-08 | Is 48 a 49 | I Ts 4 |
| 10-09 | Is 50 a 52:12 | I Ts 5 |
| 10-10 | Is 52:13 a 55 | II Ts 1 |
| 10-11 | Is 56 a 58 | II Ts 2 |
| 10-12 | Is 59 a 61 | II Ts 3 |
| 10-13 | Is 62 a 64 | I Tm 1 |
| 10-14 | Is 65 a 66 | I Tm 2 |
| 10-15 | Jr 1 a 3 | I Tm 3 |
| 10-16 | Jr 4 a 5 | I Tm 4 |
| 10-17 | Jr 6 a 7 | I Tm 5 |
| 10-18 | Jr 8 a 10 | I Tm 6 |
| 10-19 | Jr 11 a 13 | II Tm 1-2:2 |
| 10-20 | Jr 14 a 15 | II Tm 2:3-26 |
| 10-21 | Jr 16 A 17 | II Tm 3 |
| 10-22 | Jr 18 a 20 | II Tm 4 |
| 10-23 | Jr 21 a 22 | Tt 1 |
| 10-24 | Jr 23: 24 | Tt 2:1-14 |
| 10-25 | Jr 25 a 26:19 | Tt 2:15 a 3 |
| 10-26 | Jr 26:20 a 26 | Fm |
| 10-27 | Jr 29 | Hb 1 |
| 10-28 | Jr 30 a 31 | Hb 2 |
| 10-29 | Jr 32 a 33 | Hb 3 |
| 10-30 | Jr 34 a 35 | Hb 4:1-13 |
| 10-31 | Jr 36 a 37 | Hb 4:14 a 5:10 |
| 11-01 | Jr 38 a 39 | Hb 5:11 a 6 |
| 11-02 | Jr 40 a 41 | Hb 7:1-10 |
| 11-03 | Jr 42 a 43:4 | Hb 7:11-28 |
| 11-04 | Jr 43:5 a 45 | Hb 8 |
| 11-05 | Jr 46 a 47 | Hb 9:1-22 |
| 11-06 | Jr 48 a 49:6 | Hb 9:23 a 10:18 |
| 11-07 | Jr 49:7-39 | Hb 10:19-39 |
| 11-08 | Jr 50 | Hb 11:1-16 |
| 11-09 | Jr 51 | Hb 11:17-40 |
| 11-10 | Jr 52 | Hb 12:1-13 |
| 11-11 | Lm 1 a 2 | Hb 12:14-29 |
| 11-12 | Lm 3 a 5 | Hb 13 |
| 11-13 | Ez 1 a 3 | Tg 1:1-12 |
| 11-14 | Ez 4 a 7 | Tg 1:13-27 |
| 11-15 | Ez 8 a 11 | Tg 2:1-13 |
| 11-16 | Ez 12 a 13 | Tg 2:14-26 |
| 11-17 | Ez 14 | Tg 3 |
| 11-18 | Ez 15 a 16 | Tg 4 a 5:6 |
| 11-19 | Ez 17 a 19 | Tg 5:7-20 |
| 11-20 | Ez 20:1-44 | I Pe 1:1-12 |
| 11-21 | Ez 20:45 a 21 | I Pe 1:13-25 |
| 11-22 | Ez 22 | I Pe 2:1-10 |
| 11-23 | Ez 23 a 24 | I Pe 2:11 a 3:7 |
| 11-24 | Ez 25 a 27 | I Pe 3:8-22 |
| 11-25 | Ez 28 a 29 | I Pe 4 |
| 11-26 | Ez 30 a 31 | I Pe 5 |
| 11-27 | Ez 32 | II Pe 1:1-11 |
| 11-28 | Ez 33 | II Pe 1:12-21 |
| 11-29 | Ez 34 a 35 | II Pe 2 |
| 11-30 | Ez 36 | II Pe 3 |
| 12-01 | Ez 37 | I Jó 1 a 2:6 |
| 12-02 | Ez 38 a 39 | I Jó 27-17 |
| 12-03 | Ez 40 a 41 | I Jó 2:18-29 |
| 12-04 | Ez 42 a 43 | I Jó 3:1-10 |
| 12-05 | Ez 44 a 45 | I Jó 31: 11:24 |
| 12-06 | Ez 46 a 47:12 | I Jó 4 a 5:3 |
| 12-07 | Ez 47:13 a 48 | I Jó 5:4-21 |
| 12-08 | Dn 1 | II Jó |
| 12-09 | Dn 2 | III Jó |
| 12-10 | Dn 3 a 4 | Jd |
| 12-11 | Dn 5 a 6 | Ap 1 |
| 12-12 | Dn 7 a 8 | Ap 2 |
| 12-13 | Dn 9 a 10 | Ap 3 |
| 12-14 | Dn 11 a 12 | Ap 4 |
| 12-15 | Os 1 a 3 | Ap 5 |
| 12-16 | Os 4 a 7 | Ap 6 |
| 12-17 | Os 8 a 11:11 | Ap 7 |
| 12-18 | Os 11:12 a 14 | Ap 8 |
| 12-19 | Jl 1 a 3 | Ap 9 |
| 12-20 | Am 1 a 4 | Ap 10 a 11:2 |
| 12-21 | Am 5 a Ob 1 | Ap 11:3-19 |
| 12-22 | Jn 1 a 4 | Ap 12 |
| 12-23 | Mq 1 a 5:1 | Ap 13 |
| 12-24 | Mq 5:2 a 7 | Ap 14 |
| 12-25 | Na 1 a 3 | Ap 15 a 16 |
| 12-26 | Hc 1 a 3 | Ap 17 |
| 12-27 | Sf 1 a Ag 2 | Ap 18 |
| 12-28 | Zc 1 a 6:8 | Ap 19 |
| 12-29 | Zc 6:9 a 10 | Ap 20 |
| 12-30 | Zc 11 a 14 | Ap 21 |
| 12-31 | Ml 1 a 4 | Ap 22 |
