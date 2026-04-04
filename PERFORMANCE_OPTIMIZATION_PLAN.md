# 康复助手 - 性能优化实施方案

## 问题诊断

### 当前状态
- **主 Bundle**: 627KB (gzip 176KB)
- **代码分割**: 无 - 所有页面打包进单一文件
- **懒加载**: 无 - 21 个页面全部静态导入
- **首屏加载**: 约 2-3 秒（生产环境）

### 核心问题
1. `App.tsx` 中所有页面组件静态导入
2. 没有使用 `React.lazy()` 进行路由级代码分割
3. Vite 没有配置 `manualChunks` 分离 vendor 代码
4. hooks 统一从 `hooks/index.ts` 导出，tree-shaking 失效

---

## 优化方案（按优先级）

### P0 - 路由级懒加载 ( React.lazy )

**改造 App.tsx**，将静态导入改为动态导入：

```tsx
// 修改前
import DashboardPage from './pages/DashboardPage'

// 修改后
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
```

**完整改造代码见**: `apps/web/src/App.tsx.optimized`

### P0 - Vite 代码分割配置

**修改 `vite.config.ts`**，添加 `manualChunks` 配置：

```ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'react-vendor': ['react', 'react-dom', 'react-router-dom'],
        'react-query': ['@tanstack/react-query'],
        'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-select'],
        'utils-vendor': ['date-fns', 'zod', 'axios'],
        'charts': ['recharts'],
      },
    },
  },
}
```

### P1 - 优化 Hooks 导入

**修改前（低效）：**
```tsx
import { useRehabTemplates, useFitnessPlans } from '@/hooks'
```

**修改后（推荐）：**
```tsx
import { useRehabTemplates } from '@/hooks/useTemplateList'
import { useUserFitnessPlans } from '@/hooks/useFitnessPlans'
```

---

## 预期效果

| 指标 | 优化前 | 优化后 | 提升 |
|------|--------|--------|------|
| 初始 JS | 627KB | 80-120KB | ↓ 85% |
| 首屏时间 | ~2.5s | ~0.8s | ↓ 68% |
| 页面切换 | 卡顿 | 流畅 | 显著改善 |

### Bundle 分割后结构

```
assets/
├── index.js           # 入口 (~50KB)
├── LoginPage.js       # 懒加载页面
├── DashboardPage.js   # 懒加载页面
├── react-vendor.js    # React 核心 (~45KB)
├── react-query.js     # React Query (~25KB)
├── ui-vendor.js       # Radix UI (~35KB)
└── utils-vendor.js    # 工具库 (~40KB)
```

---

## 实施步骤

### 第一步：改造 App.tsx (30 分钟)
1. 将所有页面导入改为 `lazy()`
2. 添加 `Suspense` 包裹 `Routes`
3. 创建统一的 `PageLoader` 组件

### 第二步：配置 Vite (15 分钟)
1. 修改 `vite.config.ts`
2. 添加 `manualChunks` 配置
3. 重新构建测试

### 第三步：优化 Hooks (可选，30 分钟)
1. 移除 `hooks/index.ts` 的统一导出
2. 更新各页面的 import 语句

---

## 验证方法

### 构建分析
```bash
cd apps/web
npm run build
```

查看输出：
- 确认生成多个 chunk 文件
- 检查 vendor 文件是否独立

### Lighthouse 测试
1. 打开 Chrome DevTools → Lighthouse
2. 运行性能测试
3. 对比优化前后分数

### Network 面板
1. 打开 Network 面板
2. 刷新页面
3. 确认只加载必要的 chunk
4. 切换路由时观察新增请求

---

## 注意事项

1. **Suspense fallback**: 确保 loading 状态有骨架屏
2. **错误边界**: 懒加载组件需要错误边界处理
3. **预加载**: 高频页面可使用 `preload` 提前加载
4. **SEO**: 落地页（LandingPage）不建议懒加载

---

生成日期：2026-04-03
