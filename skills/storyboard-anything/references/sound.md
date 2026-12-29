# Voice and music

The tool does not create speech. Bring one audio file per scene from any recording or text-to-speech program.

```json
{ "type": "hook", "text": "It *works*", "say": "It works.", "voice": "audio/01.wav" }
```

- The scene lasts at least as long as the file plus a short pause. `seconds` can make it longer, never shorter.
- Captions are spread over the scene by word length. They follow an even voice closely and a dramatic one loosely. There is no word-level alignment yet.
- The mix is normalised to about -14 LUFS.
- `music` loops under the whole video at a low volume and fades out. Set `musicVolume` (0 to 1) to change it.

## Before using a voice or a track

- Some text-to-speech plans do not allow commercial use on the free tier. Read the terms of the voice, not only of the program.
- Do not clone a real person's voice without their permission.
- Keep title, author and licence of every track in `credits`. The build refuses music without it.
- Platforms may ask you to label realistic synthetic voices or images. Follow the rule of the platform you publish on.
