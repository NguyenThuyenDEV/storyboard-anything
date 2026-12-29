# Examples

| File | Shows | Length |
|---|---|---|
| `silent-k.json` | an English pronunciation lesson: `word`, `compare` | 23 s, vertical |
| `planet-sizes.json` | numbers with a source: `bars`, `stat` | 15 s, vertical |
| `how-it-works.json` | `code`, `steps`, `chat`, no captions | 18 s, square |
| `broken/no-source.json`, `broken/too-much-text.json` | storyboards the tool refuses, on purpose | no video |

From the repository root, after `npm install` in `skills/storyboard-anything`:

```bash
node skills/storyboard-anything/scripts/storyboard.mjs build examples/silent-k.json
```

Planet radii are from [NASA Science](https://science.nasa.gov/jupiter/jupiter-facts/). The videos have no sound: bring your own voice, see `references/sound.md` in the skill.
