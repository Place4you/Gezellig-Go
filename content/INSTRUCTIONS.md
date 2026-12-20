# Module authoring contract

One file per module: **`content/modules/<module-id>.json`**. This folder is the
single source of truth. The app imports every file here statically at build
time, so a new module needs **no app code change**. Do not edit anything in
`src/` to add a module.

## Top-level shape

```json
{
  "id": "module-3",
  "number": 3,
  "title": "Supermarket Master",
  "theme": "At the Supermarket",
  "items": [],
  "lessons": []
}
```

| Field | Rule |
| --- | --- |
| `id` | `module-<number>`, lowercase kebab. Unique across the whole repo. |
| `number` | Positive integer, shown in the UI and in progress labels. |
| `title` | Short module name (passport stamp), e.g. "Supermarket Master". |
| `theme` | Human theme for the home card, e.g. "At the Supermarket". |
| `items` | Every phrase/vocabulary item in the module (at least the ones the lessons use). |
| `lessons` | Ordered lessons. Every `lesson.moduleId` must equal the module `id`. |

## Item shape (Zod: `itemSchema`)

```json
{
  "id": "m3-waar-1",
  "nl": "Excuseer, waar vind ik de melk?",
  "en": "Excuse me, where can I find the milk?",
  "register": "formal",
  "critical": true,
  "speaker": "learner",
  "pronunciationTip": "Excuseer = eks-ku-SEER, stress on SEER.",
  "audio": "audio/module-3/m3-waar-1.mp3",
  "audioSlow": "audio/module-3/m3-waar-1-slow.mp3",
  "status": "draft"
}
```

- `register`: `formal` | `informal` | `neutral`.
- `speaker`: `learner` (you say it) | `local` (the cashier/staff reply).
- `critical`: `true` only for must-know phrases (they appear on the Emergency
  sheet, which must stay usable offline).
- `status`: always `"draft"` for new content. Only a human reviewer sets
  `"reviewed"`, and then `reviewer` is required:

  ```json
  "status": "reviewed",
  "reviewer": "Name"
  ```

- `nl`, `en`, `pronunciationTip` must be non-empty. Never invent Dutch facts,
  prices or licences; if unsure, leave it draft and write the question down.
- No extra fields: the schema is strict and the build fails on unknown keys.

## Lesson shape (Zod: `lessonSchema`)

```json
{
  "id": "m3-l1",
  "moduleId": "module-3",
  "mission": "Find what you need in the supermarket.",
  "scene": "You are in a Dutch supermarket. A staff member can point you to the right shelf.",
  "itemIds": ["m3-waar-1", "m3-waar-2"],
  "drills": [
    { "id": "m3-l1-d1", "type": "listen", "itemIds": ["m3-waar-1", "m3-waar-2"] },
    { "id": "m3-l1-d2", "type": "translate", "itemIds": ["m3-waar-4"] }
  ],
  "boss": {
    "nodes": [
      { "id": "m3-l1-b1", "itemId": "m3-waar-1" },
      { "id": "m3-l1-b2", "itemId": "m3-waar-5" }
    ],
    "passRule": "Finish all nodes with fewer than 2 mistakes."
  }
}
```

- `scene`: 2-3 plain sentences describing the situation before the phrases.
- `itemIds`: every id must exist in this module's `items`.
- `drills[].type`: `listen` | `translate` | `order` (each drill needs at least
  one `itemIds` entry that exists).
- `boss.nodes[].itemId`: must exist in `items`. The first node is the learner's
  line, later nodes play the local reply.
- `passRule`: human-readable rule; the engine uses 2 mistakes = fail.

## ID rules (never invent IDs)

Use the existing pattern, derived only from what you add:

| Thing | Pattern | Example |
| --- | --- | --- |
| Module | `module-<n>` | `module-4` |
| Item | `<module-short>-<topic>[-<n>]` | `m4-hallo-1` |
| Lesson | `<module-short>-l<n>` | `m4-l1` |
| Drill | `<lesson-id>-d<n>` | `m4-l1-d1` |
| Boss node | `<lesson-id>-b<n>` | `m4-l1-b1` |

- `<module-short>` is `m` plus the module number (`m3`, `m4`).
- IDs are stable forever: never rename or reuse an id, even if the text changes.
- Every reference (`lesson.itemIds`, `drill.itemIds`, `boss.nodes[].itemId`) must
  point at an id that exists in the same module file. Do not reference items from
  another module.
- Do not invent an id for an item that already exists; reuse the existing one.

## Audio naming rules

Audio lives under `public/audio/<module-id>/` and the item stores the public path:

- normal: `audio/<module-id>/<item-id>.mp3`
- slow: `audio/<module-id>/<item-id>-slow.mp3`

Example: item `m3-waar-1` in `module-3` uses
`audio/module-3/m3-waar-1.mp3` and `audio/module-3/m3-waar-1-slow.mp3`.
Both files must exist on disk or `npm run validate:content` fails. Generate them
with `npm run audio -- --model <voice.onnx>` (see scripts/generate-audio.ts) and
record the voice licence in `docs/DECISIONS.md`.

## Validate before committing

```powershell
npm run validate:content   # schema, ids, references, audio files exist
npm run check              # lint + typecheck + content + tests + build
```

A pasted module fails immediately when:
- JSON is invalid or a field is missing/typo'd (strict schema),
- a module/item/lesson id is duplicated,
- `lesson.moduleId` does not match the module `id`,
- a lesson, drill or boss node references an unknown item,
- an audio path has no file,
- a reviewed item has no `reviewer`.

## Fictional minimal example (do not copy the IDs)

```json
{
  "id": "module-99",
  "number": 99,
  "title": "Example Module",
  "theme": "Example Theme",
  "items": [
    {
      "id": "m99-hallo-1",
      "nl": "Hallo.",
      "en": "Hello.",
      "register": "neutral",
      "critical": false,
      "speaker": "learner",
      "pronunciationTip": "Short o, like 'hol'.",
      "audio": "audio/module-99/m99-hallo-1.mp3",
      "audioSlow": "audio/module-99/m99-hallo-1-slow.mp3",
      "status": "draft"
    }
  ],
  "lessons": [
    {
      "id": "m99-l1",
      "moduleId": "module-99",
      "mission": "Say hello.",
      "scene": "You meet someone at the door.",
      "itemIds": ["m99-hallo-1"],
      "drills": [
        { "id": "m99-l1-d1", "type": "listen", "itemIds": ["m99-hallo-1"] }
      ],
      "boss": {
        "nodes": [{ "id": "m99-l1-b1", "itemId": "m99-hallo-1" }],
        "passRule": "Finish all nodes with fewer than 2 mistakes."
      }
    }
  ]
}
```
