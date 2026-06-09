# Rehab Assistant - Summary of This Round of Changes

> Generated: 2026-04-10
> Session ID: 43d5984b-f642-4f5a-b0af-1c9f103017de

---

## 1. Admin Rehab Template Changes

### 1. Backend Changes

#### New Fields (`rehab-plan.controller.ts`, `admin.api.ts`)
```typescript
// RehabTemplate adds 3 new fields
bodyPart: string | null         // Body part (e.g. knee, shoulder)
standardImageZh: string | null  // Standard image (Chinese)
standardImageEn: string | null  // Standard image (English)
```

#### New Endpoint (`rehab-plan.controller.ts`, `admin.routes.ts`)
```typescript
PUT /api/admin/rehab-templates/:id
- Function: Update rehab template information
- Supported fields: nameZh, nameEn, rehabType, descriptionZh, descriptionEn,
           recoveryLevel, bodyPart, standardImageZh, standardImageEn
```

#### Transaction Optimization (`rehab-plan.controller.ts`)
```typescript
// Wrap the creation of UserPlan and UserPlanExercise in a Prisma transaction
const userPlan = await prisma.$transaction(async (tx) => {
  const userPlan = await tx.userPlan.create({...})
  const allTemplateExercises = await tx.rehabTemplateExercise.findMany({...})
  for (const te of allTemplateExercises) {
    await tx.userPlanExercise.create({...})
  }
  return userPlan
})
```

### 2. Frontend Changes

#### New Edit Page (`apps/web/src/pages/admin/RehabTemplateEditPage.tsx`)
- Supports editing the template's basic information
- Supports adding/removing exercise movements
- Supports configuring movement parameters (start week, end week, frequency, etc.)
- Supports adding image/video tutorial descriptions

#### API Client Update (`apps/web/src/lib/admin.api.ts`)
```typescript
// New interface type definitions
interface RehabTemplate {
  bodyPart?: string | null
  standardImageZh?: string | null
  standardImageEn?: string | null
}

// New update function
export async function updateRehabTemplate(id: string, data: {...})
```

#### Route Configuration (`admin.routes.ts`)
```typescript
router.put('/rehab-templates/:id', updateRehabTemplate)
router.put('/rehab-templates/:id/status', updateRehabTemplateStatus)
```

---

## 2. Recovery Outcome Analysis Changes

### 1. New ROM (Range of Motion) Measurement Feature

#### Backend (`apps/api/`)
| File | Function |
|------|------|
| `controllers/rom-measurement.controller.ts` | ROM measurement controller |
| `routes/rom-measurement.routes.ts` | ROM measurement routes |

**API Endpoints:**
```typescript
GET    /api/user/rom-measurements/weeks   // Get list of weeks
GET    /api/user/rom-measurements         // Get ROM data
POST   /api/user/rom-measurements/batch   // Batch create/update
DELETE /api/user/rom-measurements/:id     // Delete a single record
GET    /api/user/rom-measurements/compare // Get comparison data
```

#### Frontend (`apps/web/`)
| File | Function |
|------|------|
| `lib/rom-measurements.api.ts` | API client |
| `hooks/useRomMeasurements.ts` | React Query Hooks |
| `pages/RomInputPage.tsx` | ROM input page |
| `pages/RomComparePage.tsx` | ROM comparison page |

---

### 2. New Questionnaire Assessment System

#### Backend (`apps/api/`)
| File | Function |
|------|------|
| `controllers/survey.controller.ts` | Survey controller |
| `routes/survey.routes.ts` | Survey routes |

**API Endpoints:**
```typescript
GET  /api/user/surveys             // Get Survey status
POST /api/user/surveys/baseline    // Create baseline Survey
POST /api/user/surveys/final       // Create final Survey
GET  /api/user/surveys/compare     // Get comparison data
```

**Baseline Survey Fields (T0):**
- Basic information: age, gender, surgery type, surgery date, weeks post-op
- Psychological indicators: confidence, worry, difficulty rating
- Economic information: weekly follow-up visit count, cost, insurance coverage ratio, transportation cost

**Final Survey Fields (T1):**
- VAS pain score, degree of improvement
- Changes in psychological indicators (confidence, worry, difficulty)
- SUS (System Usability Scale, 10 items, total score auto-calculated)
- Savings indicators: follow-up visits saved, time, money
- NPS (Net Promoter Score), open-ended questions

#### Frontend (`apps/web/`)
| File | Function |
|------|------|
| `lib/surveys.api.ts` | API client |
| `hooks/useSurveys.ts` | React Query Hooks |
| `pages/BaselineSurveyPage.tsx` | Baseline questionnaire page |
| `pages/FinalSurveyPage.tsx` | Final questionnaire page |

---

### 3. Recovery Outcome Page Refactor (`RecoveryEffectPage.tsx`)

#### New Features
```typescript
// Plan selector
<Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
  {userPlans?.map((plan) => (
    <SelectItem key={plan.id} value={plan.id}>
      {plan.template?.nameZh || plan.template?.nameEn}
    </SelectItem>
  ))}
</Select>

// Four quick-action buttons
- 📏 ROM Input (rom-input)
- 📊 ROM Compare (rom-compare)
- 📝 Baseline Survey (baseline-survey)
- ✅ Final Survey (final-survey)
```

#### Route Configuration (`App.tsx`)
```typescript
<Route path="/recovery-effect/:planId/rom-input" element={<RomInputPage />} />
<Route path="/recovery-effect/:planId/rom-compare" element={<RomComparePage />} />
<Route path="/recovery-effect/:planId/baseline-survey" element={<BaselineSurveyPage />} />
<Route path="/recovery-effect/:planId/final-survey" element={<FinalSurveyPage />} />
```

---

### 4. Performance Optimization (`recovery-level.controller.ts`)

#### Resolving the N+1 Query Problem
```typescript
// Before: nested query, each plan triggers one recoveryLevels query
const allPlans = await prisma.userPlan.findMany({
  include: {
    recoveryLevels: { orderBy: { createdAt: 'desc' }, take: 1 }
  }
})

// After: batch query + in-memory assembly
const allPlans = await prisma.userPlan.findMany({}) // Does not include recoveryLevels
const planIds = allPlans.map(p => p.id)
const recoveryLevels = await prisma.userRecoveryLevel.findMany({
  where: { userPlanId: { in: planIds } }
})
// Build Map in memory
const recoveryMap = new Map<string, number>()
for (const level of recoveryLevels) {
  if (!recoveryMap.has(level.userPlanId)) {
    recoveryMap.set(level.userPlanId, level.recoveryLevel)
  }
}
```

---

## 3. Database Changes

### New Migration (`apps/api/prisma/migrations/20260409_add_rom_survey_tables/`)
- `UserBaselineSurvey` - Baseline questionnaire table
- `UserFinalSurvey` - Final questionnaire table
- `UserRomMeasurement` - ROM measurement table

---

## 4. File Inventory

### Modified Files (15)
```
apps/api/src/controllers/rehab-plan.controller.ts  (new update endpoint + transaction optimization)
apps/api/src/controllers/recovery-level.controller.ts (N+1 optimization)
apps/api/src/routes/admin.routes.ts (2 new routes)
apps/api/src/index.ts (register new routes)
apps/web/src/App.tsx (6 new routes)
apps/web/src/pages/RecoveryEffectPage.tsx (refactor + new selector)
apps/web/src/pages/admin/RehabTemplatesPage.tsx
apps/web/src/lib/admin.api.ts (new updateRehabTemplate)
apps/web/src/hooks/useRecoveryLevels.ts
apps/web/src/locales/zh/common.json (new translations)
apps/web/src/components/ImageUpload.tsx
apps/api/prisma/seed.ts
apps/api/src/lib/prisma.ts
apps/api/tsconfig.json
.claude/settings.local.json
```

### New Files (14)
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

## 5. Statistics

| Category | Count |
|------|------|
| Modified files | 15 |
| New files | 14 |
| New API endpoints | 11 |
| New page components | 5 |
| New database tables | 3 |

---

## 6. Test Status

- ✅ Rehab plan creation (transaction mode)
- ✅ Daily check-in
- ✅ ROM data input
- ✅ ROM data comparison
- ✅ Baseline questionnaire creation
- ✅ Final questionnaire creation
- ✅ Survey status query
- ✅ Recovery outcome overview (after N+1 optimization)
