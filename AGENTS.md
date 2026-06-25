# ctx2loc — Project Agent Config

## Code Standards
- no-semis
- no-comments
- tabs, no-spaces

## Build & Test
- no-build
- no-test

## Architecture
- Node.js
- no-deps
- vanilla web components with .css styles
- ES Next Modular Vanilla .mjs everywhere

## File Structure
.
├── archive - archiving generated output
├── data - database and csv files
├── docs - documentation linked from README.md
├── examples - examples for libraries and tools
├── lib - where the code lives
│   ├── api - application interface handlers
│   ├── app - business logic
│   ├── browser - frontend code using web apis
│   ├── database - storage implementation
│   └── server - backend server implementation
├── logs - realtime observability
└── public - index, indexes and assets
