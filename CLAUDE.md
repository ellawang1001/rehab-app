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
- 已确认：前后端密码校验统一为 5 位（2026-04-22 核查）

## 代码审查报告
- 完整报告：`CODE_REVIEW_REPORT.md`
- 整体评分：⭐⭐⭐⭐☆ (4.2/5)
- 关键发现：
  - ✅ 性能优化完成（代码分割、Hooks 按需导入）
  - ✅ 安全机制健全（JWT、密码哈希）
  - ⚠️ 测试覆盖率低（需补充单元/集成测试）
  - ⚠️ Controller 文件过大（checkin 800+ 行，rehab-plan 1000+ 行）

## 下一步
1. 移除后端 package.json 中的 react-router-dom（P1）
2. 拆分大型 Controller 文件（P1）
3. 补充测试覆盖率至 60%+（P2）

## 工作流程约定

### Git 纪律
- ⚠️ **代码修改后不要直接 commit/push 到 GitHub**
- 等用户明确指令（如"更新 github"、"提交代码"）时再执行 git commit 和 git push
- 修改完成后，向用户展示变更摘要，等待用户确认后再提交

### 代码编写规范
1. **方案先行**：在编写任何代码之前，先描述方案并等待批准。需求不明确时先提出澄清问题，不要猜着写
2. **任务分解**：如果一项任务需要修改超过 3 个文件，先停下来把它分解成更小的任务
3. **问题预判**：编写代码后，列出可能出现的问题，并建议相应的测试用例来覆盖这些问题
4. **Bug 修复流程**：发现 bug 时，先写一个能够重现该 bug 的测试用例，然后修复直到测试通过
5. **规则迭代**：每次用户纠正后，把新规则补充到本文件对应章节，避免重复发生

### 功能实现流程
在实现新功能后：
1. 写测试用例（覆盖正常情况 + 边界情况）
2. 运行测试
3. 如果失败，修复代码
4. 重复直到所有测试通过
5. 再给用户最终可运行版本

> 不要在测试未通过前让用户手动验证

### 执行权限
- 默认拥有本项目的执行权限，不必每一步都请求确认
- 所有操作执行后**统一汇报**
- 出错时自行调试修复
- 只有以下情况才询问：
  - 信息缺失
  - 多方案决策
  - 高风险操作（删除、重写、影响生产的操作）

**目标**：最小化无谓交互，最大化自动执行，但**重要节点必须确认**（尤其是 git 操作和数据库变更）。
