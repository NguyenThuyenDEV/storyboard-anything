# Storyboard format

```json
{
  "preset": "shorts",
  "theme": "paper",
  "lang": "en",
  "scenes": [
    { "type": "hook", "text": "You read this letter. *Nobody says it.*", "say": "One letter you never say." }
  ]
}
```

## Top level

| Field | Default | |
|---|---|---|
| `preset` | `shorts` | `shorts`, `tiktok`, `reels` (1080x1920), `portrait` (1080x1350), `square` (1080x1080), `landscape` (1920x1080) |
| `theme` | `paper` | `paper`, `night`, `mint`, `grape` |
| `font` | system font | name of a font installed on this machine |
| `lang` | `vi` for text with Vietnamese letters, else `en` | language code such as `pt-BR`. Sets number format (8,849 or 8.849), and "Source" and "say" in English, Vietnamese, Spanish, French, German, Portuguese and Indonesian |
| `fps` | 30 | |
| `music`, `musicVolume` | none | path to a file; needs `credits` |
| `credits` | none | list of lines, written to `credits.txt` |

Paths are relative to the storyboard file.

## Every scene can have

| Field | |
|---|---|
| `say` | the spoken line, shown as timed captions. It makes no sound by itself. Captions show up to 34 letters at a time and always break at the end of a sentence, so short sentences read best |
| `source` | who published the fact, shown small on screen. Required for percentages and "3 in 10" in any scene |
| `voice` | audio file of that line; the scene becomes at least as long as the audio |
| `seconds` | length. Without it, the length follows the voice, the words or the number of items |
| `pop` | `true` fills the background with the accent colour. Use once or twice per video |

Put `*stars*` around words to mark them.

## Scene types

| Type | Needs | Can have | For |
|---|---|---|---|
| `hook` | `text` | `kicker` | the opening. Complete from the very first frame |
| `stat` | `value` (number), `label`, `source` | `prefix`, `suffix`, `decimals` | one number that counts up |
| `bars` | `bars` (up to 6 of `label`, `value`), `source` | `title`, `suffix`, `show` per bar for custom text | comparing sizes |
| `list` | `items` (up to 6) | `title` | reasons, tools, tips, in any order (not numbered) |
| `steps` | `items` (up to 6) | `title` | things done in order (numbered) |
| `compare` | `wrong`, `right` | `title`, `note` | say this, not that |
| `word` | `word`, `sounds` | `silent` (letter positions from 0), `note`, `kicker` | pronunciation. `sounds` is one plain respelling such as `"nok"`; "say" is added in front |
| `chat` | `messages` (up to 5 of `from`: `me` or `them`, `text`) | `title` | dialogue, a scam message |
| `code` | `lines` (up to 8) | `title` | terminal. Start a line with `$ ` for a command, `ok ` for a green result |
| `image` | `src`, `credit` | `title`, `text`, `box` as `[left, top, width, height]` in percent | a photo or screenshot, with a frame around the part that matters |
| `end` | `text` | `action` | the last question |

A small complete storyboard is in [../assets/example.json](../assets/example.json).
