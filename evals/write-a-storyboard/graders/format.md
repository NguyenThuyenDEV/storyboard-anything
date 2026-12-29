---
type: regex
pattern: '"type"\s*:\s*"hook"[\s\S]*"type"\s*:\s*"(word|compare|end)"'
target: { source: file, path: knock.json }
---
