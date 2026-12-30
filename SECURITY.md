# Security

Report a problem privately with [GitHub's form](https://github.com/NguyenThuyenDEV/storyboard-anything/security/advisories/new). Please do not open a public issue for it. Fixes go into the latest version only.

What is worth reporting: a storyboard that runs code, reads files it does not name, or writes outside the output folder; local paths that end up in `page.html` or a video; a problem in a dependency that reaches this tool.

The tool opens its own page in your installed Chrome without any profile, runs your ffmpeg, and sends nothing anywhere. A storyboard names the pictures and sounds it uses, so read one from a stranger before you build it.
