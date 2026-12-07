# From the Beginning

A Bible timeline for everyday readers. This version is Genesis: one scrolling line from Creation to Joseph’s death. Later books can be added in sequence.

The line is labeled in approximate BC and AD years. Genesis ages are still counted as Anno Mundi from the text. Where the book gives no age, the card says so.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm test
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). `npm run build` writes a static site to `dist/`. `npm run preview` serves that build.

`npm test` rebuilds the Anno Mundi dates from `data/genesis/chronology.json` and checks them. The flood is AM 1656. Abram’s birth is AM 1948. Methuselah’s 969 years end in the flood year. Shem’s death falls after Abraham’s.

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` tests, builds, and deploys on every push to `main`.

One setting has to be flipped by hand, once:

**Settings → Pages → Build and deployment → Source: GitHub Actions**

Until that is set, the workflow has nowhere to publish. After it is set, the site is served from this repository’s GitHub Pages address. Asset paths are relative, so the same build works as a project site.

## How to use the timeline

The home screen is a single vertical timeline. A sticky bar jumps to an era. Tap an event to open its summary, references, and the people in it. Search filters the line.

**Family** and **Lifespans** are the Genesis views from the first version. They open from the links under the title. A name in a Genesis story opens that person’s card, including **Trace line to Adam**.

Dates on the line are approximate BC years plus the Anno Mundi count from Genesis. From Abraham on, the BC labels follow a conservative chronology that puts his birth near 2166 BC. Before Abraham they are marked traditional and uncertain. **About the years** explains the choice.

## What is still to come

This version is Genesis only. Later passes can append the rest of the Bible in small steps: Exodus, then the rest of the Old Testament, then the New Testament. Also still ahead: a highlighted line from Adam to Jesus, where each book sits, a place map, and a scroll progress marker.

The family tree, lifespans, and person cards are already available from the timeline. They are the Genesis views, not a second timeline.

## Data files

Stories and people are not hard-coded in the interface.

| File | What it holds |
| --- | --- |
| `data/timeline/eras.json` | The sections of the line, in order. Genesis has four. A later book adds its own sections here. |
| `data/timeline/scale.json` | How Anno Mundi years are labeled in BC. Abraham’s birth is about 2166 BC. |
| `data/genesis/people.json` | Names, parents, spouses, and short summaries |
| `data/genesis/events.json` | The Genesis stories, fitted onto the front of the timeline |
| `data/genesis/chronology.json` | The ages Genesis states, and nothing else |

`src/chronology/derive.ts` is the only place the Genesis ages are added. Events point at anchors such as `"flood"` or `"joseph-sold"` instead of storing a hand-typed year. The timeline then labels them in BC using `data/timeline/scale.json`.

A later book should get its own folder, for example `data/exodus/events.json`, and a section added to `data/timeline/eras.json`. The screen already walks the era list in order.

### Person

```json
{
  "id": "isaac",
  "name": "Isaac",
  "alsoCalled": [],
  "aliases": [],
  "sex": "m",
  "kind": "person",
  "branch": "spine",
  "fatherId": "abraham",
  "motherId": "sarah",
  "spouseIds": ["rebekah"],
  "summary": "Who this person is, in the words of Genesis.",
  "keyVerses": ["Gen 21:1–7"],
  "meaning": { "text": "Named from laughter.", "basis": "genesis" },
  "disambiguator": "Optional, when two people share a name",
  "note": "Optional caution, when the text itself is uneven",
  "badge": "Optional label such as Nations or Edom",
  "strip": false
}
```

- `id` must be unique across every book. Use lowercase words and hyphens.
- `kind` is `person` or `clan`. Clans are the peoples in the Table of Nations (Jebusites, and so on).
- `branch` is `spine` for the single line from Adam to Joseph, `cain` for Cain’s line, `nations` for Genesis 10, or `side` for everyone else. Only one child of a person may be `spine`.
- `fatherId` and `motherId` point at other ids. Leave them off when Genesis names no parent. Do not guess.
- `spouseIds` must match in both directions. A parent link does not require a spouse link (Perez is Judah and Tamar’s son; Tamar was Er’s wife).
- `alsoCalled` is for real second names in the story (Abram, Israel, Edom). `aliases` is for spellings (Enos, Salah) so search can find them.
- `meaning.basis` is `genesis` when the book explains the name, and `hebrew` for a standard meaning of the Hebrew word. The screen labels the difference.
- `strip: true` puts the person on the small overlap chart above the timeline.

Children are not stored twice. Anyone whose `fatherId` is this person shows up as their child, in the order the people appear in the file.

### Event

```json
{
  "id": "flood",
  "title": "The flood",
  "era": "primeval",
  "order": 50,
  "refs": ["Gen 6–8"],
  "summary": "What Genesis says, in plain language.",
  "personIds": ["noah", "shem", "ham", "japheth"],
  "when": { "type": "anchor", "id": "flood" }
}
```

`era` is `primeval`, `abraham`, `isaac`, or `joseph`.

`order` is the reading order on the timeline. Dated events use the year the chronology produces. Undated events keep their place in the story and are labeled **Year not stated**.

`when` is one of:

| `type` | Meaning |
| --- | --- |
| `anchor` | A year the chronology computes. `id` is `flood`, `call-abram`, `isaac-birth`, `jacob-death`, or any other anchor `derive.ts` publishes. Births are `{personId}-birth`. Deaths are `{personId}-death`. |
| `range` | From one anchor to another, such as the twenty years with Laban. |
| `bounded` | Only a limit. Cain and Abel are `before` Seth’s birth, because Seth is born when Adam is 130 and Abel is already dead. |
| `unspecified` | Genesis gives no year. Optional `contextAnchor` and `contextLabel` can point at a nearby computed year without pretending it is this event’s date. |

Summaries should say what the text says, including tensions the text leaves standing (Esau’s two lists of wives, the Midianite and Ishmaelite traders, narrative order versus the ages). They should not add a scene, a motive, or a year.

### Chronology

`chronology.json` stores the numbers a verse states:

- `begettings`: father’s age when a named son is born (Genesis 5, 11, 16, 21, 25).
- `lifespans`: the total years, and, when the verse gives them, the years after the son’s birth.
- `flood`: Noah is 600 (Genesis 7:6).
- `shemArphaxad`: Shem is 100 two years after the flood (Genesis 11:10). This, not Genesis 5:32, fixes Shem’s year. Genesis 5:32 says Noah was 500 when he fathered Shem, Ham, and Japheth, without a year for each son.
- `sarah`, `joseph`, `laban`, `jacobInEgypt`, and `ageFacts`: the other ages the patriarchal dates are built from (Genesis 12, 17, 21, 23, 25, 26, 30, 31, 37, 41, 45, 47, 50).

Abram is dated to the year Terah is 70 (Genesis 11:26), which is AM 1948. The file’s notes explain that reading, Sarah’s ninety years, and the BC conversion. The screen’s **About the years** panel shows those notes.

Creation is year 0. A birth “at 130” is year 130. That is why the flood, 1,656 years of ages after Creation, is AM 1656.

## Add the next book

Exodus can be added without rewriting Genesis.

1. Create `data/exodus/people.json` and `data/exodus/events.json` in the same shapes as Genesis.
2. Reuse a Genesis `id` when the person is already here (`moses` would be new; `jacob` would not be copied).
3. Register the book in `src/books.ts`. People and events are merged. Duplicate ids are an error.
4. Add any new era filters in `src/eras.ts`.
5. Dates that are just the next scene can use `"when": { "type": "unspecified", "note": "..." }` until that book’s own ages are written down.
6. If the book has ages of its own, add `data/exodus/chronology.json` and teach `src/chronology/derive.ts` to read it. Keep the new math in that one module, and extend `src/chronology/derive.test.ts` so the sum is checked from the data.
7. Run `npm test` and `npm run build`.

The interface already loops over `src/books.ts`. A second book’s people join the same family tree wherever `fatherId` points at someone already listed.
