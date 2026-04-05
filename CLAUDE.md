# 康复助手 - CLAUDE 会话记忆

## 项目概况
康复助手是一个帮助用户记录手术信息、生成个性化康复计划、追踪训练进度和记录身体数据的应用。

## 技术栈
- **后端**: Node.js + Express + TypeScript + Prisma + PostgreSQL
- **前端**: React 18 + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **认证**: JWT + bcryptjs
- **架构**: Monorepo (npm workspaces)

## 服务端口
- API: `http://localhost:3000`
- Web: `http://localhost:3003` (Vite 自动切换)
- PostgreSQL: `localhost:5432`

## 管理员账号
- Email: `admin@localhost`
- 密码：`wangok1`

## 项目结构
```
apps/
  api/          # 后端服务
    src/
      controllers/   # 控制器
      routes/        # 路由
      middleware/    # 中间件
      lib/           # 工具库
    prisma/
      schema.prisma  # 数据库模型
  web/          # 前端服务
    src/
      pages/         # 页面组件
      components/    # UI 组件
      lib/           # API 客户端
```

## 核心功能状态
✅ 认证系统 (JWT)
✅ 管理后台 (动作/阶段/模板)
✅ 手术记录管理
✅ 康复计划生成
✅ 打卡系统 (今日/历史/统计)
✅ 身体数据记录 (体重/BMI/体脂率/肌肉量/ROM)
✅ 进度可视化
✅ 通知设置 (邮件/提醒/缺卡检测)
✅ 通知历史

## 启动命令
```bash
cd /d/claude/rehab-project
npm run dev
```

## 重要配置
- API 端口：`apps/api/.env` → `PORT=3000`
- Web 端口：`apps/web/vite.config.ts` → `port: 3001`
- API 地址：`apps/web/.env` → `VITE_API_URL=http://localhost:3000`

## 数据库模型 (15 个)
User, Exercise, RehabPhase, RehabTemplate, RehabTemplateExercise,
FitnessTemplate, FitnessTemplateExercise, Surgery, UserRehabPlan,
UserFitnessPlan, UserPlanExercise, UserCheckin, Notification,
BodyMeasurement, UserNotificationPreference

## 测试状态
- 后端测试：11 个用例 (auth.routes.test.ts - 9 个，index.test.ts - 2 个)
- 前端测试：8 个用例 (Button.test.tsx - 5 个，utils.test.ts - 3 个)
- 测试覆盖率：~15% (目标 60%+)
- 已知问题：前后端密码验证不一致 (前端 5 位 vs 后端 8 位) - P0 待修复

## 代码审查报告
- 完整报告：`CODE_REVIEW_REPORT.md`
- 整体评分：⭐⭐⭐⭐☆ (4.2/5)
- 关键发现：
  - ✅ 性能优化完成（代码分割、Hooks 按需导入）
  - ✅ 安全机制健全（JWT、密码哈希）
  - ⚠️ 测试覆盖率低（需补充单元/集成测试）
  - ⚠️ Controller 文件过大（checkin 800+ 行，rehab-plan 1000+ 行）

## 下一步
1. 修复前后端密码验证不一致问题（P0）
2. 移除后端 package.json 中的 react-router-dom（P1）
3. 拆分大型 Controller 文件（P1）
4. 补充测试覆盖率至 60%+（P2）

## 工作流程约定
- ⚠️ **代码修改后不要直接 commit/push 到 GitHub**
- 等用户明确指令（如"更新 github"、"提交代码"）时再执行 git commit 和 git push
- 修改完成后，向用户展示变更摘要，等待用户确认后再提交
