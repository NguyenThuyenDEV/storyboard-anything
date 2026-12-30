# Changelog

Versions follow [Semantic Versioning](https://semver.org). Until 2.0.0 these stay compatible: the storyboard fields, the commands and options, the exit codes and the names of the output files. Pictures may change in any version, and a check may become stricter in a minor version.

## [Unreleased]

## [1.0.0] - 2026-12-30

First tagged release. The first commit, on 29 December 2026, was marked 0.1.0 and never released.

### Added

- `lint` explains values of the wrong kind (a number where text belongs, `"seconds": "3"`, a message without `from`) and points out misspelled fields.
- `preview` measures the layout in your browser, in about two seconds and without a video.
- Vietnamese is recognised by its letters. "Source" and "say" appear in seven languages, and numbers follow `lang` (8,849 or 8.849).
- More statistics are caught without a source: "9 trên 10", "cứ 10 người", "7 of 10", "three in four", "73 pct", "Prozent", "por cento", "persen".
- Nine storyboards in `tests/boards`, each with an expected result, measured in a real browser on Linux, Windows and macOS.
- A daily build of two videos, kept for 14 days. A Vietnamese README, a changelog, a roadmap and a security note.
- `--version`, and `doctor` says how to install ffmpeg on your system.

### Changed

- The two phrases of a `compare` scene stay on one line each when they fit, and the strike-through is thinner.
- The source of a chart is on screen from the first bar, not only after the last. `preview` and `build` also report a bar that crosses text.
- A silent video is announced in one line instead of a warning on every build.

### Fixed

- Marked words lost the tails of g, p and y below the coloured band. The band now follows the real letters, also with stacked Vietnamese accents.
- The highlighted word in a caption covered part of the line above.
- A wrong value in a storyboard gave a JavaScript error such as "Cannot read properties of null".
- On a busy Windows machine a good build could print "ERROR: The process with PID ... could not be terminated". Chrome now gets time to quit.
- `check` on a missing or damaged file printed ffmpeg's internal messages.
- A misspelled option was ignored.
- `claude plugin validate` rejected the marketplace file.

[Unreleased]: https://github.com/NguyenThuyenDEV/storyboard-anything/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/NguyenThuyenDEV/storyboard-anything/releases/tag/v1.0.0
