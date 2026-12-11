---
name: Bun Runtime and Package Manager
description: Best practices for using Bun as a JavaScript runtime and package manager
---

# Bun Expert Skill

## Overview

Bun is a fast all-in-one JavaScript runtime and package manager. Use this skill for Bun-specific features, installation, and optimization patterns.

## Key Features

### Package Management

- **Install packages**: `bun install` (or `bun i`)
- **Add dependencies**: `bun add <package>` (or `bun a`)
- **Remove packages**: `bun remove <package>`
- **Update packages**: `bun update`
- **Lock file**: `bun.lockb` (binary format for speed)

### Running Scripts

- **Run script**: `bun run <script-name>`
- **Run file directly**: `bun <file.ts>` - TypeScript works out of the box!
- **Watch mode**: `bun --watch <file.ts>`

### Performance Optimizations

- **2-4x faster** than npm/yarn for package installation
- **Native TypeScript** support without compilation
- **Hot reloading** with `--hot` flag
- **Built-in bundler**: `bun build`

### Testing

- **Run tests**: `bun test`
- **Jest-compatible** API
- **Fast execution** using native code

### Web Server

```typescript
Bun.serve({
  port: 3000,
  fetch(req) {
    return new Response('Hello from Bun!')
  },
})
```

## Best Practices

1. **Use bun.lockb**: Commit it to source control
2. **Prefer bun run over npm run**: Much faster startup
3. **Use built-in APIs**: `Bun.file()`, `Bun.write()`, etc are optimized
4. **TypeScript without config**: Works by default, no tsconfig needed for simple cases

## Common Patterns

### Reading Files

```typescript
const file = Bun.file('./data.json')
const data = await file.json()
```

### Writing Files

```typescript
await Bun.write('output.txt', 'Hello, World!')
```

### Environment Variables

```typescript
const apiKey = Bun.env.API_KEY // or process.env.API_KEY
```

## Migration from npm/yarn

- Replace `npm install` with `bun install`
- Replace `npm run` with `bun run`
- Replace `npx` with `bunx`
