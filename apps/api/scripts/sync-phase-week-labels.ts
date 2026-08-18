/**
 * Synchronize catalog phase labels to an existing database without reseeding it.
 *
 * Default mode is a dry run. Pass --apply only after reviewing its output.
 * This script updates only RehabTemplatePhase.weekLabel for catalog templates;
 * it never creates or deletes rows.
 */
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

type Catalog = {
  plans: Array<{
    id: string
    phases: Array<{ sortOrder: number; weekLabel?: string | null }>
  }>
}

const prisma = new PrismaClient()
const here = path.dirname(fileURLToPath(import.meta.url))
const catalog: Catalog = JSON.parse(
  readFileSync(path.join(here, '..', 'prisma', 'content', 'rehab-catalog.json'), 'utf8')
)
const apply = process.argv.includes('--apply')

async function main() {
  const expected = new Map<string, string | null>()
  for (const plan of catalog.plans) {
    for (const phase of plan.phases) {
      expected.set(`${plan.id}:${phase.sortOrder}`, phase.weekLabel ?? null)
    }
  }

  const templates = await prisma.rehabTemplate.findMany({
    where: { id: { in: catalog.plans.map((plan) => plan.id) } },
    select: {
      id: true,
      phases: { select: { id: true, sortOrder: true, weekLabel: true } },
    },
  })

  const foundTemplates = new Set(templates.map((template) => template.id))
  const missingTemplates = catalog.plans.map((plan) => plan.id).filter((id) => !foundTemplates.has(id))
  const updates: Array<{ id: string; templateId: string; before: string | null; after: string | null }> = []
  const unexpectedPhases: string[] = []
  const foundPhaseKeys = new Set<string>()

  for (const template of templates) {
    for (const phase of template.phases) {
      const key = `${template.id}:${phase.sortOrder}`
      if (!expected.has(key)) {
        unexpectedPhases.push(key)
        continue
      }
      foundPhaseKeys.add(key)

      const after = expected.get(key) ?? null
      if (phase.weekLabel !== after) {
        updates.push({ id: phase.id, templateId: template.id, before: phase.weekLabel, after })
      }
    }
  }

  const missingPhases = [...expected.keys()].filter((key) => !foundPhaseKeys.has(key))

  if (missingTemplates.length || missingPhases.length || unexpectedPhases.length) {
    throw new Error(
      `Catalog/database shape mismatch. Missing templates: ${missingTemplates.join(', ') || 'none'}; ` +
      `missing phases: ${missingPhases.join(', ') || 'none'}; ` +
      `unexpected phases: ${unexpectedPhases.join(', ') || 'none'}`
    )
  }

  console.log(`${apply ? 'Applying' : 'Dry run'}: ${updates.length} phase week labels to update.`)
  for (const update of updates) {
    console.log(`  ${update.templateId}: ${update.before ?? '(empty)'} -> ${update.after ?? '(empty)'}`)
  }

  if (!apply || updates.length === 0) return

  await prisma.$transaction(
    updates.map((update) =>
      prisma.rehabTemplatePhase.update({
        where: { id: update.id },
        data: { weekLabel: update.after },
      })
    )
  )
  console.log(`Updated ${updates.length} phase week labels.`)
}

main()
  .catch((error) => {
    console.error('Phase week-label synchronization failed:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
