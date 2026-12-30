# What the checks mean

## Before drawing (`lint`)

| Message | Fix |
|---|---|
| a number needs a "source", is a statistic and needs a "source" | Add who published it, or remove the number. Checked in `stat`, `bars`, and for percentages, "9 out of 10" and "3 in 10" everywhere. It only sees that a source is named, not that it is real or right: open it yourself |
| an image needs a "credit" | Add where it is from and its licence |
| words per second | Cut words in `say`, or raise `seconds`. The limit is 3.4 spoken words per second |
| must be text in quotes, must be a number, must look like ... | A value of the wrong kind. The message shows the right form |
| does nothing in ..., is not a field of a storyboard | Warning. Usually a misspelled name; the known ones are listed |
| N words on screen for ... s | Cut words, or raise `seconds`. The limit is 5 words per second |
| the most that stays readable is ... | Split the scene in two |
| hook has N words | Cut to 12 |

## On the finished layout (`preview`, and `build` before rendering)

Measured in a real browser with the fonts on this machine. Text is first shrunk to fit.

| Message | Fix |
|---|---|
| too much text for the scene | Shorter items, or two scenes |
| text had to shrink to ... px | Same: it only fits because it became tiny. The least is 36 px on a 1080 px wide video. No check has an off switch, because nobody could read the result |
| is outside the safe area | Usually a long word that cannot wrap. Use a shorter one |
| overlaps | Checked while things move too. Shorten one of the two |
| caption does not fit | Shorten the sentence |
| nothing changes on screen from ... | Warning. Add an item, a caption, or shorten the scene |

## On the video file (`build` and `check`)

| Message | How it is measured |
|---|---|
| size, length | against the preset |
| the first frame is empty | almost no difference between light and dark in frame 0 |
| flash | average brightness jumps by more than 25 of 255 and back within 0.2 s |
| black frames | average brightness under 20 with almost no detail |
| nothing moves | no visible change for more than 4 s, warning |
| loudness | warning when more than 2 LU from -14 LUFS |
| may crackle | true peak above -0.5 dBFS |
| silence | quieter than -45 dB for 2 s, warning |

## What they cannot see

Wrong facts, a made-up source, a statistic in unusual wording, a misspelled word, a mispronounced word, a boring video, a joke that offends. Look at `sheet.jpg`, listen once, and have a person approve it.
