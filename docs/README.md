# Documentation

`melperjs` is a lightweight utility library split into two entry points:

- **Core module** (`melperjs`): browser-safe helpers that run in any JavaScript environment.
- **Node module** (`melperjs/node`): Node.js-specific helpers built on `crypto`, `fs`, `child_process`, `os`, and more. Importing it in a browser fails.

## Usage

```javascript
// ES Module
import * as helper from "melperjs";
import * as nodeHelper from "melperjs/node";

// CommonJS
const helper = require("melperjs");
const nodeHelper = require("melperjs/node");
```

The package ships dual ESM/CJS builds with TypeScript declarations, so both forms work.

## Sections

- [General Functions](general.md): browser-safe helpers (`melperjs`)
- [Node.js Functions](./node.md): Node-only helpers (`melperjs/node`)
