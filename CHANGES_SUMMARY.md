# 康复助手 - 本次改动总结

> 生成日期：2026-04-10  
> 会话 ID：43d5984b-f642-4f5a-b0af-1c9f103017de

---

## 一、管理类康复模板修改

### 1. 后端改动

#### 新增字段 (`rehab-plan.controller.ts`, `admin.api.ts`)
```typescript
// RehabTemplate 新增 3 个字段
bodyPart: string | null         // 身体部位（如 knee, shoulder）
standardImageZh: string | null  // 标准图片（中文）
standardImageEn: string | null  // 标准图片（英文）
```

#### 新增接口 (`rehab-plan.controller.ts`, `admin.routes.ts`)
```typescript
PUT /api/admin/rehab-templates/:id
- 功能：更新康复模板信息
- 支持字段：nameZh, nameEn, rehabType, descriptionZh, descriptionEn, 
           recoveryLevel, bodyPart, standardImageZh, standardImageEn
```

#### 事务优化 (`rehab-plan.controller.ts`)
```typescript
// 将 UserPlan 和 UserPlanExercise 的创建包裹在 Prisma 事务中
const userPlan = await prisma.$transaction(async (tx) => {
  const userPlan = await tx.userPlan.create({...})
  const allTemplateExercises = await tx.rehabTemplateExercise.findMany({...})
  for (const te of allTemplateExercises) {
    await tx.userPlanExercise.create({...})
  }
  return userPlan
})
```

### 2. 前端改动

#### 新增编辑页面 (`apps/web/src/pages/admin/RehabTemplateEditPage.tsx`)
- 支持编辑模板基本信息
- 支持添加/删除练习动作
- 支持配置动作参数（开始周次、结束周次、频率等）
- 支持添加图文/视频教程描述

#### API 客户端更新 (`apps/web/src/lib/admin.api.ts`)
```typescript
// 新增接口类型定义
interface RehabTemplate {
  bodyPart?: string | null
  standardImageZh?: string | null
  standardImageEn?: string | null
}

// 新增更新函数
export async function updateRehabTemplate(id: string, data: {...})
```

#### 路由配置 (`admin.routes.ts`)
```typescript
router.put('/rehab-templates/:id', updateRehabTemplate)
router.put('/rehab-templates/:id/status', updateRehabTemplateStatus)
```

---

## 二、康复效果分析修改

### 1. 新增 ROM 关节活动度测量功能

#### 后端 (`apps/api/`)
| 文件 | 功能 |
|------|------|
| `controllers/rom-measurement.controller.ts` | ROM 测量控制器 |
| `routes/rom-measurement.routes.ts` | ROM 测量路由 |

**API 接口：**
```typescript
GET    /api/user/rom-measurements/weeks   // 获取周数列表
GET    /api/user/rom-measurements         // 获取 ROM 数据
POST   /api/user/rom-measurements/batch   // 批量创建/更新
DELETE /api/user/rom-measurements/:id     // 删除单条
GET    /api/user/rom-measurements/compare // 获取对比数据
```

#### 前端 (`apps/web/`)
| 文件 | 功能 |
|------|------|
| `lib/rom-measurements.api.ts` | API 客户端 |
| `hooks/useRomMeasurements.ts` | React Query Hooks |
| `pages/RomInputPage.tsx` | ROM 录入页面 |
| `pages/RomComparePage.tsx` | ROM 对比页面 |

---

### 2. 新增问卷评估系统

#### 后端 (`apps/api/`)
| 文件 | 功能 |
|------|------|
| `controllers/survey.controller.ts` | Survey 控制器 |
| `routes/survey.routes.ts` | Survey 路由 |

**API 接口：**
```typescript
GET  /api/user/surveys             // 获取 Survey 状态
POST /api/user/surveys/baseline    // 创建基线 Survey
POST /api/user/surveys/final       // 创建终期 Survey
GET  /api/user/surveys/compare     // 获取对比数据
```

**基线 Survey 字段 (T0)：**
- 基本信息：年龄、性别、手术类型、手术日期、术后周数
- 心理指标：信心度、担忧度、难度评分
- 经济信息：每周复诊次数、费用、医保比例、交通成本

**终期 Survey 字段 (T1)：**
- VAS 疼痛评分、改善程度
- 心理指标变化（信心、担忧、难度）
- SUS 系统可用性量表（10 题，自动计算总分）
- 节省指标：节省复诊次数、时间、金钱
- NPS 净推荐值、开放性问题

#### 前端 (`apps/web/`)
| 文件 | 功能 |
|------|------|
| `lib/surveys.api.ts` | API 客户端 |
| `hooks/useSurveys.ts` | React Query Hooks |
| `pages/BaselineSurveyPage.tsx` | 基线问卷页面 |
| `pages/FinalSurveyPage.tsx` | 终期问卷页面 |

---

### 3. 康复效果页面重构 (`RecoveryEffectPage.tsx`)

#### 新增功能
```typescript
// 计划选择器
<Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
  {userPlans?.map((plan) => (
    <SelectItem key={plan.id} value={plan.id}>
      {plan.template?.nameZh || plan.template?.nameEn}
    </SelectItem>
  ))}
</Select>

// 四个快捷操作按钮
- 📏 ROM 录入 (rom-input)
- 📊 ROM 对比 (rom-compare)  
- 📝 基线问卷 (baseline-survey)
- ✅ 终期问卷 (final-survey)
```

#### 路由配置 (`App.tsx`)
```typescript
<Route path="/recovery-effect/:planId/rom-input" element={<RomInputPage />} />
<Route path="/recovery-effect/:planId/rom-compare" element={<RomComparePage />} />
<Route path="/recovery-effect/:planId/baseline-survey" element={<BaselineSurveyPage />} />
<Route path="/recovery-effect/:planId/final-survey" element={<FinalSurveyPage />} />
```

---

### 4. 性能优化 (`recovery-level.controller.ts`)

#### 解决 N+1 查询问题
```typescript
// 优化前：嵌套查询，每个 plan 触发一次 recoveryLevels 查询
const allPlans = await prisma.userPlan.findMany({
  include: {
    recoveryLevels: { orderBy: { createdAt: 'desc' }, take: 1 }
  }
})

// 优化后：批量查询 + 内存组装
const allPlans = await prisma.userPlan.findMany({}) // 不包含 recoveryLevels
const planIds = allPlans.map(p => p.id)
const recoveryLevels = await prisma.userRecoveryLevel.findMany({
  where: { userPlanId: { in: planIds } }
})
// 内存构建 Map
const recoveryMap = new Map<string, number>()
for (const level of recoveryLevels) {
  if (!recoveryMap.has(level.userPlanId)) {
    recoveryMap.set(level.userPlanId, level.recoveryLevel)
  }
}
```

---

## 三、数据库变更

### 新增迁移 (`apps/api/prisma/migrations/20260409_add_rom_survey_tables/`)
- `UserBaselineSurvey` - 基线问卷表
- `UserFinalSurvey` - 终期问卷表  
- `UserRomMeasurement` - ROM 测量表

---

## 四、文件清单

### 修改的文件 (15 个)
```
apps/api/src/controllers/rehab-plan.controller.ts  (新增更新接口 + 事务优化)
apps/api/src/controllers/recovery-level.controller.ts (N+1 优化)
apps/api/src/routes/admin.routes.ts (新增 2 条路由)
apps/api/src/index.ts (注册新路由)
apps/web/src/App.tsx (新增 6 条路由)
apps/web/src/pages/RecoveryEffectPage.tsx (重构 + 新增选择器)
apps/web/src/pages/admin/RehabTemplatesPage.tsx
apps/web/src/lib/admin.api.ts (新增 updateRehabTemplate)
apps/web/src/hooks/useRecoveryLevels.ts
apps/web/src/locales/zh/common.json (新增翻译)
apps/web/src/components/ImageUpload.tsx
apps/api/prisma/seed.ts
apps/api/src/lib/prisma.ts
apps/api/tsconfig.json
.claude/settings.local.json
```

### 新增的文件 (14 个)
```
apps/api/src/controllers/rom-measurement.controller.ts
apps/api/src/routes/rom-measurement.routes.ts
apps/api/src/controllers/survey.controller.ts
apps/api/src/routes/survey.routes.ts
apps/web/src/lib/rom-measurements.api.ts
apps/web/src/lib/surveys.api.ts
apps/web/src/hooks/useRomMeasurements.ts
apps/web/src/hooks/useSurveys.ts
apps/web/src/pages/RomInputPage.tsx
apps/web/src/pages/RomComparePage.tsx
apps/web/src/pages/BaselineSurveyPage.tsx
apps/web/src/pages/FinalSurveyPage.tsx
apps/web/src/pages/admin/RehabTemplateEditPage.tsx
apps/api/prisma/migrations/20260409_add_rom_survey_tables/
```

---

## 五、统计

| 类别 | 数量 |
|------|------|
| 修改文件 | 15 |
| 新增文件 | 14 |
| 新增 API 接口 | 11 |
| 新增页面组件 | 5 |
| 新增数据库表 | 3 |

---

## 六、测试状态

- ✅ 康复计划创建（事务模式）
- ✅ 每日打卡
- ✅ ROM 数据录入
- ✅ ROM 数据对比
- ✅ 基线问卷创建
- ✅ 终期问卷创建
- ✅ Survey 状态查询
- ✅ 康复效果概览（N+1 优化后）
