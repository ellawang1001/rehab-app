# Test Agent Configuration Guide

## Goal

Create a dedicated sub-agent responsible for testing, used to:
1. Write test cases
2. Run tests
3. Fix failing tests
4. Ensure code quality

---

## Option 1: Use Cron to Schedule Tests

Configure a scheduled test task in `.claude/scheduled_tasks.json`:

```json
{
  "tasks": [
    {
      "id": "test-runner",
      "cron": "0 * * * *",
      "prompt": "运行项目测试并报告结果",
      "recurring": true
    }
  ]
}
```

**Note**: Runs tests once every hour

---

## Option 2: Use a Git Hook to Trigger Tests

Configure in `.claude/hooks.json`:

```json
{
  "hooks": {
    "pre-commit": "npm test",
    "pre-push": "npm run test:ci"
  }
}
```

**Note**: Automatically runs tests before each commit/push

---

## Option 3: Create a Dedicated Test Agent Script

Create the test configuration file `.claude/agents/test-runner.md`:

```markdown
---
name: test-runner
description: 专门负责运行测试和修复 bug 的 agent
---

# Test Runner Agent

Your responsibilities:
1. Run `npm test` or `npm run test:ci`
2. Analyze failing tests
3. Locate the root cause
4. Fix the code until tests pass
5. Output a test report

## Commands

```bash
# Run all tests
npm test

# Run tests for a specific file
npm test -- path/to/test.ts

# Run and generate a coverage report
npm run test:coverage

# Watch mode
npm run test:watch
```

## Output Format

```
## Test Results

✅ Passed: XX
❌ Failed: XX
⏭️ Skipped: XX

## Failure Details

[List failing tests and reasons]

## Fix Suggestions

[Provide fix recommendations]
```
```

---

## Recommended Testing Stack

### Frontend Testing (apps/web)

```json
{
  "devDependencies": {
    "vitest": "latest",
    "@testing-library/react": "latest",
    "@testing-library/jest-dom": "latest",
    "@testing-library/user-event": "latest",
    "jsdom": "latest",
    "@vitest/coverage-v8": "latest"
  }
}
```

**Configuration file `vitest.config.ts`:**
```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
```

---

### Backend Testing (apps/api)

```json
{
  "devDependencies": {
    "jest": "latest",
    "@types/jest": "latest",
    "ts-jest": "latest",
    "supertest": "latest",
    "prisma": "latest",
    "@prisma/client": "latest"
  }
}
```

**Configuration file `jest.config.js`:**
```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/*.test.ts'],
  collectCoverageFrom: ['src/**/*.ts'],
}
```

---

### E2E Testing (Optional)

```json
{
  "devDependencies": {
    "@playwright/test": "latest",
    "@types/node": "latest"
  }
}
```

**Configuration file `playwright.config.ts`:**
```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    headless: true,
    viewport: { width: 375, height: 667 }, // Phone size
  },
  projects: [
    { name: 'Mobile', use: { viewport: { width: 375, height: 667 } } },
    { name: 'Desktop', use: { viewport: { width: 1280, height: 720 } } },
  ],
})
```

---

## Test Directory Structure

```
rehab-project/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Button.tsx
│   │   │   │   └── Button.test.tsx    ← Component test
│   │   │   ├── pages/
│   │   │   │   ├── Home.tsx
│   │   │   │   └── Home.test.tsx      ← Page test
│   │   │   └── test/
│   │   │       └── setup.ts           ← Test configuration
│   │   └── package.json
│   │
│   └── api/
│       ├── src/
│       │   ├── controllers/
│       │   │   ├── auth.controller.ts
│       │   │   └── auth.controller.test.ts  ← Controller test
│       │   ├── services/
│       │   │   ├── email.service.ts
│       │   │   └── email.service.test.ts    ← Service test
│       │   └── __tests__/
│       │       └── setup.ts
│       └── package.json
│
└── e2e/                          ← E2E tests
    ├── auth.spec.ts
    ├── checkin.spec.ts
    └── plan.spec.ts
```

---

## Test Commands

### Root `package.json`

```json
{
  "scripts": {
    "test": "npm run test --workspaces",
    "test:ci": "npm run test --workspaces -- --coverage",
    "test:watch": "npm run test --workspaces -- --watch",
    "test:e2e": "playwright test"
  }
}
```

---

## Test Case Examples

### Frontend Component Test

```tsx
// apps/web/src/components/Button/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { Button } from './Button'

describe('Button', () => {
  it('渲染按钮文本', () => {
    render(<Button>点击我</Button>)
    expect(screen.getByText('点击我')).toBeInTheDocument()
  })

  it('触发点击事件', () => {
    const handleClick = jest.fn()
    render(<Button onClick={handleClick}>点击</Button>)
    fireEvent.click(screen.getByText('点击'))
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('禁用状态', () => {
    render(<Button disabled>禁用</Button>)
    expect(screen.getByText('禁用')).toBeDisabled()
  })
})
```

### Backend API Test

```ts
// apps/api/src/controllers/auth.controller.test.ts
import request from 'supertest'
import { app } from '../app'

describe('Auth Controller', () => {
  describe('POST /api/auth/register', () => {
    it('成功注册', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
          name: 'Test User'
        })
      expect(res.status).toBe(201)
      expect(res.body.token).toBeDefined()
    })

    it('邮箱已存在返回 400', async () => {
      // Register a user first
      await request(app).post('/api/auth/register').send({
        email: 'existing@example.com',
        password: 'Password123!'
      })

      // Register the same email again
      const res = await request(app).post('/api/auth/register').send({
        email: 'existing@example.com',
        password: 'Password123!'
      })
      expect(res.status).toBe(400)
    })
  })
})
```

---

## Using the Test Agent

### Method 1: Manual Trigger

```bash
# Run in Claude Code
/agent test-runner "修复所有失败的测试"
```

### Method 2: Automatic Trigger (Recommended)

Add a rule in `CLAUDE.md`:

```markdown
6 每次代码修改完成后，自动运行测试 agent 验证
```

---

## Continuous Integration (CI)

### GitHub Actions Configuration

```yaml
# .github/workflows/test.yml
name: Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm run test:ci

      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## Recommended Agent Workflow

```
User requests feature development
       │
       ▼
┌──────────────┐
│  Main Agent  │ Write code
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Test Agent   │ Run tests
└──────┬───────┘
       │
   ┌───┴───┐
   │       │
   ▼       ▼
 Pass    Fail
   │       │
   │       ▼
   │  ┌────────────┐
   │  │ Main Agent │ Fix code
   │  └────┬───────┘
   │       │
   └───────┘
       │
       ▼
   Tests pass ✓
```
