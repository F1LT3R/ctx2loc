# Goal
Develop a global cli tool to calculate ideal LOC for modules for given context windows. 

# Details
If I'm generating code with an llm, using 128k context, I should break the modules for my software into the optimal size, so as to match what can be: (( a) INPUT to the Code Harness, and b) OUTPUT from the Code Harness, C) To the optimal scale with what can be generated / coded from scratch within that same token window, or reading existing code in that module and making changes, eg: 1) fixes, 2) updates, and 3) refactors, with configurable room / buffer for error and resolution )). This will give me a basic floor for building agentic workflows, and for configuring coding harnesses sessions to get the best quality output from the tokens available. 

## Method
Given that the llm session's output quality is bound by a limit (default to 60%), where people ideally compact, develop a mathematical function that I can use to calculate the optimal LOC I should shoot for when generating modules.

ie:
> "What is the ideal module size in LOC I should generate/update for a given context window for a given set of code requirements?"

### Variables

1. Context Window Size
2. System Message Size
3. Compaction Boundary
4. Task Input Tokens for Initial Generation
5. Task Input Tokens for Changes
6. Task Input Tokens for Initial Generation
7. Task Input Tokens for Changes
8. Error Tokens Size
9. Error Tokens Turn Count
10. Resolution Tokens Turn Size
11. Resolution Tokens Turn Size

### Example Code Requirements

Use these example code requirements for the default config for the mathematical function. You MUST also account for the root Pi Coding Agent config on this system at `~/.pi/agent/AGENTS.md` – which you can account for as the "System Message Size" – which would include the tokens from an AGENTS.md or a CLAUDE.md, etc.

#### Code Standards
- no-semis
- no-comments
- tabs, no-spaces

#### Build & Test
- no-build
- no-test

#### Architecture
- Node.js
- no-deps
- vanilla web components with .css styles
- ES Next Modular Vanilla .mjs everywhere

#### File Structure
.
├── archive - archiving generated output
├── data - database and csv files
├── docs - documentation linked from README.md
├── examples - examples for libraries and tools
├── lib - where the code lives
│   ├── api - application interface handlers
│   ├── app - business logic
│   ├── browser - frontend code using web apis
│   ├── database - storage implementation
│   └── server - backend server implementation
├── logs - realtime observability
└── public - index, indexes and assets