# 🧮 ctx2loc Formula

## 📐 Mathematical Model

```
Variables 🌟:
  C  = context window (tokens)          🪟
  S  = system prompt / agent config     📋
  B  = compaction boundary (fraction)   📊
  I  = task input for initial gen       🆕
  J  = task input for changes           ♻️
  E  = error token budget (per turn)    🐛
  e  = error turn count                 🔄
  R  = resolution token budget (turn)   ✨
  r  = resolution turn count            🔁
  K  = tokens per line of code          📐
  H  = thinking budget                  🧠

Derivation 🏗️:

  Net window:       N = C - S
  Task overhead:    T = { I if mode="generate", J if mode="change" }
  Error overhead:   X = E × e
  Resolution overhead: Y = R × r
  After overhead:   A = N - T - X - Y
  Effective budget: P = A × B
  Generation budget: G = max(0, P - H)
  Ideal LOC:       LOC = floor(G / K)

If N ≤ 0 or A ≤ 0, ideal LOC is 0 ❌.

Thinking tokens (H) are subtracted AFTER compaction 🧠 → because they
represent parallel consumption — the model reasons while generating,
and the reasoning tokens count against the same context window 🪟.
```

## 📊 Default Parameter Values

| Symbol 🔤 | Default 🔄 | Rationale 💡 |
|-----------|-----------|------------|
| C | 128,000 | Standard GPT-4-class context 🪟 |
| S | auto | Scanned from **system-level** (`~/.pi/agent/AGENTS.md` / `CLAUDE.md`) **and project-level** (`./AGENTS.md` / `./CLAUDE.md`) 🔍 |
| B | 0.6 | Output quality degrades past 60% 📊 |
| I | 500 | Prompt describing module for first-time generation 🆕 |
| J | 300 | Lighter prompt for updating existing code ♻️ |
| E | 200 | Error reproduction + fix prompt per turn 🐛 |
| e | 2 | Two error-fix cycles budgeted 🔄 |
| R | 300 | Self-review/refinement prompt per turn ✨ |
| r | 1 | One refinement cycle 🔁 |
| K | 4 | Compact JS (no-semis, no-comments, tabs) ≈ 4 tok/LOC 📐 |
| H | 0 | No CoT allocated by default 🧠 |

## 📝 Examples

### 🧊 No thinking budget (default)

Given a 128k context window with a project-level AGENTS.md (~190 tokens):

```
N  = 128000 - 190 = 127810
T  = 500
X  = 200 × 2 = 400
Y  = 300 × 1 = 300
A  = 127810 - 500 - 400 - 300 = 126610
P  = 126610 × 0.6 = 75966
H  = 0
G  = 75966 - 0 = 75966
LOC = floor(75966 / 4) = 18991
```

→ 🎯 **Ideal module size: 18,991 LOC**

### 🧠 With 8k thinking budget

```
N  = 128000 - 190 = 127810
T  = 500
X  = 200 × 2 = 400
Y  = 300 × 1 = 300
A  = 127810 - 500 - 400 - 300 = 126610
P  = 126610 × 0.6 = 75966
H  = 8000
G  = 75966 - 8000 = 67966
LOC = floor(67966 / 4) = 16991
```

→ 🎯 **Ideal module size: 16,991 LOC** (8k thinking budget reduces output by ~2,000 LOC)

If a system-level AGENTS.md is also present at `~/.pi/agent/`, its tokens are added to `S` before calculation 🔢.
