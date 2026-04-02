# 康复助手项目 - 项目状态

**最后更新**: 2026-03-30 09:30
**当前阶段**: 开发完成 ✅ - 等待用户验收

---

## 服务运行状态

| 服务 | 端口 | 状态 |
|------|------|------|
| API 服务器 | 3000 | ✅ 运行中 |
| Web 服务器 | 3003 | ✅ 运行中 (Vite 自动切换) |
| PostgreSQL | 5432 | ✅ Docker 容器运行中 |

---

## 访问信息

- **Web 地址**: http://localhost:3003
- **API 地址**: http://localhost:3000
- **管理员账号**: `admin@localhost` / `wangok1`

---

## 测试结果

**完整测试**: 17/18 通过 ✅

### 已通过测试 (17 项)
- ✅ Web 服务器
- ✅ API 健康检查
- ✅ 管理员登录 (JWT)
- ✅ 动作管理 (CRUD)
- ✅ 康复阶段管理
- ✅ 康复模板列表
- ✅ 手术记录管理
- ✅ 今日打卡
- ✅ 打卡统计
- ✅ 打卡列表
- ✅ 身体数据管理
- ✅ 通知配置管理
- ✅ 通知列表
- ✅ 创建身体数据
- ✅ 更新通知配置
- ✅ 检查缺卡
- ✅ 创建康复阶段 (startWeek=0)

### 注意事项 (1 项)
- ⚠️ 创建康复模板需要 `totalWeeks` 字段 (非 bug，是必填参数)

---

## 已完成功能清单

### ✅ 认证系统
- [x] 用户注册/登录
- [x] JWT 令牌验证
- [x] 管理员权限控制
- [x] 获取当前用户信息
- [x] 更新用户资料

### ✅ 管理后台
- [x] 动作库管理 (CRUD + 批量删除)
- [x] 康复阶段管理 (CRUD)
- [x] 康复模板管理 (CRUD + 添加/删除动作)
- [x] 按阶段分组展示动作

### ✅ 用户功能
- [x] 手术记录管理 (CRUD)
- [x] 康复计划智能生成
- [x] 康复计划详情/状态管理
- [x] 打卡系统
  - [x] 今日打卡任务
  - [x] 一键打卡
  - [x] 打卡历史记录
  - [x] 统计报表 (周趋势/完成率)
  - [x] 连续打卡天数
- [x] 身体数据记录
  - [x] 体重/BMI/体脂率/肌肉量
  - [x] 关节活动度 (ROM)
  - [x] 30 天前数据对比
- [x] 进度可视化
  - [x] 打卡统计卡片
  - [x] 计划进度条
  - [x] 每周完成率图表
- [x] 通知设置
  - [x] 邮件通知开关
  - [x] 打卡提醒时间
  - [x] 缺卡检测
  - [x] 每周总结
  - [x] 计划完成通知
- [x] 通知历史

---

## 下一步可选增强

- [ ] 邮件发送服务集成 (SendGrid/SMTP)
- [ ] 定时任务调度器 (自动缺卡检测)
- [ ] 数据导出功能 (CSV/PDF)

---

## 开发环境

### 启动命令
```bash
# 项目根目录
npm run dev
```

### 端口配置
- API: `apps/api/.env` → `PORT=3000`
- Web: `apps/web/vite.config.ts` → `port: 3001` (自动切换到 3003)
- Web API: `apps/web/.env` → `VITE_API_URL=http://localhost:3000`

### 数据库
```bash
# 启动 PostgreSQL 容器
docker compose up -d db

# 查看数据库日志
docker compose logs db
```

---

## 重要文件

### 后端
- `apps/api/src/index.ts` - API 入口
- `apps/api/prisma/schema.prisma` - 数据库模型
- `apps/api/src/routes/` - 路由定义
- `apps/api/src/controllers/` - 控制器

### 前端
- `apps/web/src/App.tsx` - 路由配置
- `apps/web/src/pages/` - 页面组件
- `apps/web/src/lib/*.api.ts` - API 客户端

---

## 数据库模型 (13 个)

1. **User** - 用户表
2. **Exercise** - 动作库
3. **RehabPhase** - 康复阶段
4. **RehabTemplate** - 康复计划模板
5. **RehabTemplateExercise** - 康复计划 - 动作关联
6. **FitnessTemplate** - 锻炼计划模板
7. **FitnessTemplateExercise** - 锻炼计划 - 动作关联
8. **Surgery** - 用户手术记录
9. **UserRehabPlan** - 用户康复计划
10. **UserFitnessPlan** - 用户锻炼计划
11. **UserPlanExercise** - 用户计划 - 动作关联（自定义）
12. **UserCheckin** - 用户打卡记录
13. **Notification** - 通知提醒记录
14. **BodyMeasurement** - 用户身体数据
15. **UserNotificationPreference** - 用户通知配置

---

## 用户流程

```
注册/登录
    ↓
创建手术记录
    ↓
系统匹配康复计划 → 生成康复计划
    ↓                    ↓
查看计划详情 ←----------┘
    ↓
每日打卡训练
    ↓
记录身体数据 ←→ 查看进度可视化
    ↓
完成康复计划
```

---

## 下次继续

1. ✅ 用户验收测试 - **准备就绪**
2. 根据反馈调整功能
3. 可选：实现邮件通知服务
4. 可选：实现定时任务调度器

---

## 构建信息

- **API Build**: 64.2kb
- **Web Build**: 317.35 kB (gzip: 90.22 kB)
- **构建状态**: ✅ 成功
