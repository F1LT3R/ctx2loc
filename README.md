# 🧠 ctx2loc 📏

**Context → Lines of Code** — Calculate the ideal module size 📐 (in LOC) for a given LLM context window 🪟.

> *When you're generating code with an LLM (e.g., 128k context), you need to break your software modules into sizes that fit optimally within the token budget ⏳. This tool tells you exactly how large each module should be so that the LLM can generate, read, fix, update, or refactor it in a single session ⚡.*

---

## 📸 Screenshot

![ctx2loc web UI](docs/screenshot.png)

> *Formula model on the left, calculator on the right — defaults yield **19,020 LOC**.*

---

## 📦 Install

```bash
# Global install via npm 🎯
npm install -g ctx2loc

# Or run directly from the repo 🏃
node lib/app/ctx2loc.mjs
```

---

## 🚀 Usage

### 🔥 Quick CLI

```bash
# Defaults (128k context, 60% compaction, ~4 tok/LOC)
ctx2loc

# Custom context window 🎛️
ctx2loc --context 32000 --compaction 0.5

# Change mode ↪️ (lower task input overhead)
ctx2loc --mode change

# All options ⚙️
ctx2loc --context 128000 --system 2500 --compaction 0.6 --tokens-per-loc 4 --mode generate
```

### 🎮 Interactive Mode

```bash
ctx2loc --interactive
# or
ctx2loc -i
```

Walks through each variable step-by-step 👣.

---

## 📋 Variable Reference

| Flag ⚐ | Default 🔄 | Description 📝 |
|---------|------------|---------------|
| `--context` | 128000 | Total context window tokens 🪟 |
| `--system` | auto | System prompt token count 🔍 (auto-detected from `~/.pi/agent/AGENTS.md`/`CLAUDE.md` **and** project-level `./AGENTS.md`/`./CLAUDE.md`) |
| `--compaction` | 0.6 | Fraction of remaining budget usable for generation output 📊 |
| `--tokens-per-loc` | 4 | Estimated tokens consumed per line of code 📐 |
| `--mode` | generate | `generate` 🆕 or `change` ♻️ (change has lower task input overhead) |
| `--thinking-budget` | 0 | Tokens reserved for model extended thinking 🧠 / CoT reasoning |
| `--task-init` | 500 | Task prompt tokens for initial generation 🆕 |
| `--task-change` | 300 | Task prompt tokens for changes ♻️ |
| `--error-tok` | 200 | Tokens per error-resolution turn 🐛 |
| `--error-turns` | 2 | Number of error-resolution turns budgeted 🔄 |
| `--resolution-tok` | 300 | Tokens per resolution turn ✨ |
| `--resolution-turns` | 1 | Number of resolution turns budgeted 🔁 |

---

## ⚙️ How it Works

```
context window (C) 🪟
  └─ system message (S)          ← AGENTS.md / CLAUDE.md (system + project level)
  └─ net window (C - S) 🔲
       └─ task input overhead 📝 ← prompt describing the module
       └─ error resolution 🐛   ← turns × tokens for fixing mistakes
       └─ resolution budget ✨   ← turns × tokens for iterative improvement
       └─ after overhead 🔻      ← remaining tokens
            └─ compaction boundary 📊 ← only X% usable for generation quality
            └─ effective budget 💰
                 └─ thinking budget 🧠 ← CoT / extended thinking tokens
                 └─ generation budget 🏗️
                      └─ ÷ tokens/LOC 📐  ← divide by tokens per line of code
                      └─ = IDEAL LOC 🎯  ← optimal module size
```

### 🤔 Why Thinking Budget?

Many frontier models (Claude, Gemini, o-series) use extended thinking 🧠 or chain-of-thought reasoning. These thinking tokens consume from the same pool as the output tokens and directly reduce the amount available for code generation. Setting `--thinking-budget <N>` subtracts N tokens from the effective budget after compaction.

### 🕵️ System Message Scanning

The tool auto-discovers system prompt size by scanning **two** locations:

1. **🏠 System-level**: `~/.pi/agent/AGENTS.md` and `~/.pi/agent/CLAUDE.md` — the root Pi Coding Agent config
2. **📁 Project-level**: `./AGENTS.md` and `./CLAUDE.md` in the current working directory

Both are summed to give the total `systemSize` token count 📊. You can override with `--system <tokens>` to skip auto-detection ⏭️.

### 📊 Why Compaction Boundary?

LLM output quality degrades as you approach the full context limit 🎚️. By default only 60% of the available budget is allocated for generation output — the rest is headroom for coherence and quality ✨.

---

## 📐 Default Configuration

Located in `data/defaults.json`. Designed for:

- **Code standards**: 🚫 semicolons, 🚫 comments, tabs 🔄 no-spaces
- **Build/test**: 🚫 build, 🚫 test
- **Architecture**: Node.js, no-deps, vanilla web components, ES Modules (.mjs)

Adjust `tokensPerLoc` for different coding styles (more verbose languages may need 5-6 tokens/LOC).
