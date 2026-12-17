# Ano Bíblico Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the church's annual reading plan on "Hoje" and on a full-year sheet, with optional start, check marks, missed days, repeat readings and past years.

**Architecture:** One static JSON file per language holds the plan. Date and progress rules are pure functions in `lib/annualPlan.ts`. A new context holds the saved record and today's date; a card, a sheet page and a start dialog read from it.

**Tech Stack:** Expo SDK 57, React Native 0.86, React 19.2, react-native-paper 5.14, date-fns 4, AsyncStorage 2.2, Jest 29 (jest-expo). No new packages.

**Spec:** `docs/ano-biblico.md`. Visual reference: the prototype linked there.

## Global Constraints

- Version stays `3.3.0` and no package is added, so the feature ships as an over-the-air update.
- References only, never Bible text.
- Dates are local `yyyy-MM-dd` strings made with date-fns `format`. Never `toISOString`.
- All text uses `InputLabel` and the translation files. No bare `Text`.
- Inside a paper `Dialog` or `Menu`, app contexts are not available: read them outside and pass values in, including `fontSize`.
- Colours: background `#000000`, card `#1D1B20`, accent `#dac132`, text on accent `#1A1600`, muted text `#B5B0B8`.
- Touch targets are at least 44 high. Missed and today are shown in words, not only colour.
- Lint rules: no `console.log`, expression-bodied arrows, print width 120.
- Run tests with `npx jest` (`npm test` starts watch mode).
- Work on a branch named `ano-biblico`.
- Executed natively in one session, with one independent review at the end.

## Review Focus

1. Saved data that is damaged or has an unexpected shape: the app opens with an empty plan instead of crashing (Task 2).
2. 29 February: no reading, never missed, no crash on the card or sheet (Tasks 2 and 4).
3. Marks made on 31 December and read on 1 January: last year keeps them, this year is not started (Task 2).
4. Storage fails to load: no buttons appear, so nothing can overwrite existing marks (Task 3).
5. The app stays open overnight: today moves on when it returns to the foreground (Task 3).

## Files

| File | Purpose |
| --- | --- |
| `assets/data/ano-biblico.pt-br.json`, `.en-us.json` | The plan, one per language |
| `lib/annualPlan.ts` | Pure rules: readings, missed days, marks, years |
| `lib/__tests__/annualPlan.test.ts`, `annualPlanData.test.ts` | Tests |
| `contexts/AnnualPlanContext.tsx` | Saved record, today's date, actions |
| `components/StartPlanDialog.tsx` | Start, change start, stop |
| `components/AnnualPlanCard.tsx` | Card on "Hoje" |
| `pages/annualPlan.tsx`, `app/ano-biblico.tsx` | The sheet and its route |
| Modified | `contexts/I18nContext.tsx`, `app/_layout.tsx`, `components/FullDay.tsx`, `pages/home.tsx`, `assets/translations/*.json`, `CLAUDE.md`, `docs/README.md` |

---

### Task 1: Plan data in both languages

**Files:** Create the two JSON files and `lib/__tests__/annualPlanData.test.ts`. Modify `contexts/I18nContext.tsx`.

**Interfaces:**
- Produces: JSON shaped `[string, string][][]` (12 months, days in order, `[Old Testament, New Testament]`); `useI18n().annualPlan: AnnualPlan`, with `export type AnnualPlan = [string, string][][]` declared in `lib/annualPlan.ts`.

- [ ] **Step 1: Write the failing test**

```ts
import pt from '@/assets/data/ano-biblico.pt-br.json';
import en from '@/assets/data/ano-biblico.en-us.json';

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const numbers = (plan: string[][][]) => plan.map((m) => m.map((d) => d.map((r) => r.match(/\d+/g))));

describe.each([['pt-br', pt], ['en-us', en]])('%s plan', (_, plan) => {
  it('has two readings for every day of a 365-day year', () => {
    expect(plan.map((m) => m.length)).toEqual(DAYS);
    plan.flat().forEach((day) => {
      expect(day).toHaveLength(2);
      day.forEach((reading) => expect(reading.trim()).not.toBe(''));
    });
  });
});

it('has the same chapters and verses in both languages', () => expect(numbers(en)).toEqual(numbers(pt)));

it('uses the corrected readings and full book names', () => {
  expect(pt[0][0]).toEqual(['Gênesis 1 a 2', 'Mateus 1']);
  expect(pt[3][20][1]).toBe('Lucas 19:47 a 20:18');
  expect(pt[3][28][1]).toBe('Lucas 24:13-53');
  expect(pt[4][1]).toEqual(['2 Samuel 1 a 2', 'João 2:1-25']);
  expect(pt[9][25]).toEqual(['Jeremias 26:20 a 28', 'Filemom']);
  expect(pt[11][4][1]).toBe('1 João 3:11-24');
  expect(en[11][20]).toEqual(['Amos 5 to Obadiah 1', 'Revelation 11:3-19']);
});
```

- [ ] **Step 2: Run `npx jest annualPlanData`.** Expected: FAIL, module not found.
- [ ] **Step 3: Generate both files** with a throwaway script (not committed) from the transcription table in the spec, applying every row of its corrections table and the "Jó" to "Jo" note below it. Write one day per line.
  - Portuguese keeps `a` between chapters and uses the book names in the prototype (`1 Crônicas`, `Cânticos`, `Filemom`, `Tiago`).
  - English replaces ` a ` with ` to ` and uses standard KJV names (`Song of Solomon`, `1 Chronicles`, `Philemon`, `James`, `Revelation`).
  - "Jó" in the Old Testament column is Job. Only the New Testament column becomes João.
- [ ] **Step 4: Check continuity** with a throwaway script: in each column every reading starts where the previous one ended, from Genesis 1 to Malachi 4 and from Matthew 1 to Revelation 22. Expected: no gaps or overlaps.
- [ ] **Step 5: Register the files** as `annualPlan` in the `english` and `portuguese` objects, the context type, its default and its provider value.
- [ ] **Step 6: Run `npx jest annualPlanData && npx tsc --noEmit`.** Expected: PASS, no type errors.
- [ ] **Step 7: Commit** `Add annual reading plan data`.

### Task 2: Plan rules

**Files:** Create `lib/annualPlan.ts` and `lib/__tests__/annualPlan.test.ts`.

**Interfaces (produces):**

```ts
export type AnnualPlan = [string, string][][];
export type Reading = { year: number; round: number; startedOn: string | null; read: string[] }; // read: 'MM-dd'
export const toDayKey: (date: Date) => string; // local 'MM-dd'
export const parseReadings: (raw: string | null) => Reading[];
export const getDays: (plan: AnnualPlan) => string[]; // all 365 day keys in order
export const getTexts: (plan: AnnualPlan, day: string) => [string, string] | undefined;
export const getCurrent: (readings: Reading[], today: Date) => Reading | undefined; // highest started round this year
export const getMissed: (plan: AnnualPlan, reading: Reading | undefined, today: Date) => string[]; // round 1 only
export const getNext: (plan: AnnualPlan, reading: Reading) => string | undefined; // first unread; undefined when complete
export const toggleDay: (readings: Reading[], year: number, round: number, day: string) => Reading[];
export const startFirst: (readings: Reading[], startedOn: string) => Reading[]; // round 1 of that year, keeping its marks
export const startNext: (plan: AnnualPlan, readings: Reading[], today: Date) => Reading[]; // only if current is complete
export const stopPlan: (readings: Reading[], year: number) => Reading[]; // round 1
export const getHistory: (readings: Reading[], today: Date) => Reading[]; // for the menu, newest first
```

`getHistory` always includes the current year, adding an unstarted round 1 when there is none.

- [ ] **Step 1: Write the failing tests** for: no missed days before starting; counting from the start date and leaving out today; counting from January (59 missed on 1 March); 29 February has no texts and is never missed; a new year is not started and keeps last year in the history; stopping keeps marks and the history entry; toggling does not change the original; a second round cannot start until all 365 days are read; after it starts, the first unread day is `01-01`, nothing is missed, and round 1 keeps its 365 marks; damaged saved data (`null`, empty, not JSON, wrong types) reads as `[]`; saved data reads back unchanged.
- [ ] **Step 2: Run `npx jest lib/__tests__/annualPlan.test.ts`.** Expected: FAIL, functions not defined.
- [ ] **Step 3: Implement** the functions above.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `Add annual plan rules`.

### Task 3: Saved record and today's date

**Files:** Create `contexts/AnnualPlanContext.tsx`. Modify `app/_layout.tsx`.

**Interfaces:**
- Consumes: Task 2 functions.
- Produces: `useAnnualPlan(): { loaded: boolean; today: Date; readings: Reading[]; current: Reading | undefined; toggle: (reading: Reading, day: string) => void; start: (from: 'today' | 'january') => void; startAgain: () => void; stop: () => void }`, and default export `AnnualPlanProvider`.

- [ ] **Step 1: Implement the provider.**
  - Storage key `annualPlan`. Read it with AsyncStorage directly, not `usePersistedState`, which has no loaded flag and cannot save updater functions.
  - If `getItem` rejects, log with `console.error` and leave `loaded` false.
  - Actions do nothing while `loaded` is false. They update state with an updater function, so two quick taps both count. An effect saves the record whenever it changes after loading.
  - `today` is state, set again when `AppState` becomes `active`. Remove the listener on unmount.
  - `start` and `stop` use `new Date()` at the moment of the tap. `january` saves `<year>-01-01`.
- [ ] **Step 2: Place `AnnualPlanProvider`** directly inside `I18nProvider`, around `DataContextProvider`.
- [ ] **Step 3: Run `npx tsc --noEmit && npx expo lint`.** Expected: no errors.
- [ ] **Step 4: Commit** `Add annual plan context`.

### Task 4: Card and start dialog on "Hoje"

**Files:** Create `components/AnnualPlanCard.tsx` and `components/StartPlanDialog.tsx`. Modify `components/FullDay.tsx`, `pages/home.tsx`, both translation files.

**Interfaces:**
- Consumes: `useAnnualPlan`, `useI18n().annualPlan`, Task 2 functions.
- Produces: `<StartPlanDialog visible={boolean} onDismiss={() => void} />`; `FullDay` prop `children?: ReactNode`, drawn just before `<Copyright />`.

- [ ] **Step 1: Add the copy** under `annualPlan` in both files, plus top-level `months` (`"1"` to `"12"`) and `weekDaysShort` (`"1"` Sunday to `"7"`, such as `dom` / `Sun`).

| Key | pt-br | en-us |
| --- | --- | --- |
| `title` | Ano Bíblico | Annual Bible Reading |
| `titleYear` | Ano Bíblico {{year}} | Bible Reading {{year}} |
| `readingFor` | Leitura de {{day}} de {{month}} | Reading for {{month}} {{day}} |
| `noReading` | Hoje não há leitura. Aproveite para colocar a leitura em dia. | No reading today. A good day to catch up. |
| `startButton` | Iniciar ano bíblico | Start annual reading |
| `startShort` | Iniciar | Start |
| `markRead` / `read` | Marcar como lido / Lido | Mark as read / Read |
| `upToDate` | Leitura em dia | Up to date |
| `missedOne` / `missedMany` | 1 dia em atraso / {{count}} dias em atraso | 1 day behind / {{count}} days behind |
| `seeYear` | Ver o ano todo | See the whole year |
| `notStarted` | Você ainda não começou | You haven't started yet |
| `totalRead` | {{count}} de 365 dias lidos | {{count}} of 365 days read |
| `monthRead` | {{count}} de {{total}} lidos | {{count}} of {{total}} read |
| `goTo` | Ir para {{day}} de {{month}} | Go to {{month}} {{day}} |
| `missedTag` / `todayTag` | Atraso / Hoje | Behind / Today |
| `changeStart` | Mudar início | Change start |
| `previousMonth` / `nextMonth` | Mês anterior / Próximo mês | Previous month / Next month |
| `nextReading` | Próxima leitura | Next reading |
| `nextTag` | Próxima | Next |
| `undo` | Desfazer | Undo |
| `finished` | Você concluiu o Ano Bíblico! | You finished the annual reading! |
| `startAgain` | Começar nova leitura | Start a new reading |
| `round` | {{year}} · {{round}} leitura | {{year}} · {{round}} reading |
| `dialog.title` | De onde você quer começar? | Where do you want to start? |
| `dialog.today` / `dialog.todayHint` | Começar hoje / Os dias anteriores não contam como atraso | Start today / Earlier days won't count as behind |
| `dialog.january` / `dialog.januaryHint` | Acompanhar desde janeiro / Você marca o que já leu e recupera o resto | Follow from January / Mark what you've read and catch up on the rest |
| `dialog.stop` / `dialog.stopHint` | Parar o ano bíblico / Suas marcações ficam guardadas | Stop the annual reading / Your marks are kept |
| `dialog.cancel` | Agora não | Not now |

- [ ] **Step 2: Build `StartPlanDialog`** following `WhatsNewDialog`. Read `fontSize`, `translate` and the actions outside `Portal` and set sizes through `style`. Show the stop option only when the current year is started. Each choice acts, then calls `onDismiss`. Content scrolls at the largest text size.
- [ ] **Step 3: Build `AnnualPlanCard`** to match the prototype.
  - Returns `null` until `loaded`.
  - Not started: start button. On 1 January it calls `start('january')` directly; otherwise it opens the dialog.
  - Started: the mark button toggles today's key. Missed count in the accent colour, or `upToDate`.
  - All 365 read: `finished` and a `startAgain` button, in any round.
  - Round 2 and on: `nextReading` with the first unread day's texts. Marking it moves to the next, and `undo` unmarks the last one. Total read in place of the missed count.
  - No reading today (round 1): `noReading` in place of the readings, and no mark button.
  - "See the whole year" goes to `/ano-biblico`.
- [ ] **Step 4: Add `children` to `FullDay`** and pass the card only from `pages/home.tsx`.
- [ ] **Step 5: Run `npx tsc --noEmit && npx expo lint && npx jest`.** Expected: all pass. A missing `/ano-biblico` route type is resolved by creating `app/ano-biblico.tsx` with an empty page here; Task 5 fills it.
- [ ] **Step 6: Check in the running app:** start today, start from January, mark and unmark, text size 12 and 32, both languages, and that a day opened from search has no card.
- [ ] **Step 7: Commit** `Show the annual reading on the home page`.

### Task 5: The sheet

**Files:** Create `pages/annualPlan.tsx` and fill `app/ano-biblico.tsx`.

**Interfaces:** Consumes everything above. Route file only renders the page, like the others.

- [ ] **Step 1: Build the header.** `PageHeader` with back, title and the two text-size buttons (`useAccessibility`). With more than one entry in `getHistory`, the title is a paper `Menu` of readings. Entries read `round` when their year has more than one, otherwise the year.
- [ ] **Step 2: Build the summary.**
  - Current year, started: missed count, `totalRead`, `goTo` for the oldest missed day, and `changeStart`.
  - Current year, not started: `notStarted` and `startShort`, with the same 1 January rule as the card.
  - Round 2 and on: `totalRead`, plus `startAgain` when complete.
  - Past readings: `totalRead` only.
- [ ] **Step 3: Build the month.** Arrows stop at January and December. Rows come from the plan, so 29 February has none.
  - Each row is one `Pressable` with `accessibilityRole="checkbox"`, its checked state, and a label holding date, readings and any tag.
  - Tapping toggles the day. In the current year before starting, it opens the start dialog instead (on 1 January, it starts the plan). Past readings always toggle.
  - Missed and today tags appear only in round 1 of the current year. Round 2 and on tag the first unread day with `nextTag`.
- [ ] **Step 4: Scroll to the right day:** today on opening (the first unread day in round 2 and on), the missed day after `goTo`, the top after changing month or year. Use row `onLayout`, since heights change with text size.
- [ ] **Step 5: Run `npx tsc --noEmit && npx expo lint && npx jest`.** Expected: all pass.
- [ ] **Step 6: Check in the running app:** marks match "Hoje" both ways, `goTo` moves to the next missed day after checking one, month and place are kept after switching to another app and back, text size 32. For past years and second readings, save sample readings in storage, then remove them.
- [ ] **Step 7: Commit** `Add the annual reading sheet`.

### Task 6: News, docs and release check

**Files:** Modify both `assets/translations/whats-new.*.json`, `CLAUDE.md`, `docs/README.md`, `docs/ano-biblico.md`.

- [ ] **Step 1: Put the news first in the `3.3.0` entries:** "Novo: Ano Bíblico. Acompanhe a leitura diária, marque o que já leu e recupere os dias em atraso." / "New: Annual Bible Reading. Follow the daily reading, mark what you've read and catch up on missed days."
- [ ] **Step 2: Update docs.** CLAUDE.md gains the new context, route, files and the `Portal` note, and its outdated versions are corrected (SDK 57, React Native 0.86, React 19.2.3). `docs/README.md` links the spec. The spec's status becomes built.
- [ ] **Step 3: Run `npx expo-doctor`, `npx jest`, `npx tsc --noEmit` and `npx expo lint`,** and confirm `git diff master -- package.json app.json` is empty. Expected: all pass; report any `expo-doctor` warning that also exists on `master`.
- [ ] **Step 4: Commit** `Announce the annual reading plan`.
- [ ] **Step 5: Stop and ask the owner** before any `eas update`. Publishing reaches every user on 3.3.0. The command, once approved: `eas update --channel production --message "Ano Bíblico"`.
