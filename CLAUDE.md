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
- 完整测试：17/18 通过
- 已知问题：创建康复模板需要 `totalWeeks` 字段 (非 bug)

## 下一步
1. 用户验收测试
2. 根据反馈调整
3. 可选：邮件服务集成
4. 可选：定时任务调度器
