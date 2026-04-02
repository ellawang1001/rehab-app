# 测试 Agent 配置指南

## 目标

创建一个专门负责测试的子 agent，用于：
1. 编写测试用例
2. 运行测试
3. 修复失败的测试
4. 确保代码质量

---

## 方案一：使用 Cron 定时触发测试

在 `.claude/scheduled_tasks.json` 中配置定时测试任务：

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

**说明**：每小时运行一次测试

---

## 方案二：使用 Git Hook 触发测试

在 `.claude/hooks.json` 中配置：

```json
{
  "hooks": {
    "pre-commit": "npm test",
    "pre-push": "npm run test:ci"
  }
}
```

**说明**：每次 commit/push 前自动运行测试

---

## 方案三：创建专用测试 Agent 脚本

创建测试配置文件 `.claude/agents/test-runner.md`：

```markdown
---
name: test-runner
description: 专门负责运行测试和修复 bug 的 agent
---

# Test Runner Agent

你的职责：
1. 运行 `npm test` 或 `npm run test:ci`
2. 分析失败的测试
3. 定位问题原因
4. 修复代码直到测试通过
5. 输出测试报告

## 命令

```bash
# 运行所有测试
npm test

# 运行特定文件测试
npm test -- path/to/test.ts

# 运行并生成覆盖率报告
npm run test:coverage

# 监听模式
npm run test:watch
```

## 输出格式

```
## 测试结果

✅ 通过：XX 个
❌ 失败：XX 个
⏭️ 跳过：XX 个

## 失败详情

[列出失败的测试和原因]

## 修复建议

[给出修复方案]
```
```

---

## 推荐的测试技术栈

### 前端测试 (apps/web)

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

**配置文件 `vitest.config.ts`：**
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

### 后端测试 (apps/api)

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

**配置文件 `jest.config.js`：**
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

### E2E 测试（可选）

```json
{
  "devDependencies": {
    "@playwright/test": "latest",
    "@types/node": "latest"
  }
}
```

**配置文件 `playwright.config.ts`：**
```ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    headless: true,
    viewport: { width: 375, height: 667 }, // 手机尺寸
  },
  projects: [
    { name: 'Mobile', use: { viewport: { width: 375, height: 667 } } },
    { name: 'Desktop', use: { viewport: { width: 1280, height: 720 } } },
  ],
})
```

---

## 测试目录结构

```
rehab-project/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── Button.tsx
│   │   │   │   └── Button.test.tsx    ← 组件测试
│   │   │   ├── pages/
│   │   │   │   ├── Home.tsx
│   │   │   │   └── Home.test.tsx      ← 页面测试
│   │   │   └── test/
│   │   │       └── setup.ts           ← 测试配置
│   │   └── package.json
│   │
│   └── api/
│       ├── src/
│       │   ├── controllers/
│       │   │   ├── auth.controller.ts
│       │   │   └── auth.controller.test.ts  ← 控制器测试
│       │   ├── services/
│       │   │   ├── email.service.ts
│       │   │   └── email.service.test.ts    ← 服务测试
│       │   └── __tests__/
│       │       └── setup.ts
│       └── package.json
│
└── e2e/                          ← E2E 测试
    ├── auth.spec.ts
    ├── checkin.spec.ts
    └── plan.spec.ts
```

---

## 测试命令

### 根目录 `package.json`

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

## 测试用例示例

### 前端组件测试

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

### 后端 API 测试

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
      // 先注册一个用户
      await request(app).post('/api/auth/register').send({
        email: 'existing@example.com',
        password: 'Password123!'
      })

      // 再次注册相同邮箱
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

## 使用 Test Agent

### 方法 1：手动触发

```bash
# 在 Claude Code 中运行
/agent test-runner "修复所有失败的测试"
```

### 方法 2：自动触发（推荐）

在 `CLAUDE.md` 中添加规则：

```markdown
6 每次代码修改完成后，自动运行测试 agent 验证
```

---

## 持续集成（CI）

### GitHub Actions 配置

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

## 推荐的 Agent 工作流程

```
用户请求功能开发
       │
       ▼
┌──────────────┐
│  主 Agent    │ 编写代码
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Test Agent   │ 运行测试
└──────┬───────┘
       │
   ┌───┴───┐
   │       │
   ▼       ▼
 通过    失败
   │       │
   │       ▼
   │  ┌────────────┐
   │  │ 主 Agent   │ 修复代码
   │  └────┬───────┘
   │       │
   └───────┘
       │
       ▼
   测试通过 ✓
```
