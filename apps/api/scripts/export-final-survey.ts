import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';
import { resolve } from 'path';

const prisma = new PrismaClient();

function escape(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  const s = String(v).replace(/"/g, '""');
  return /[",\n\r]/.test(s) ? `"${s}"` : s;
}

async function main() {
  const rows = await prisma.userFinalSurvey.findMany({
    include: { User: { select: { email: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  });

  const outPath = resolve(process.cwd(), '../../user-final-survey.csv');

  if (rows.length === 0) {
    writeFileSync(outPath, '﻿');
    console.log(`No rows. Wrote empty file: ${outPath}`);
    return;
  }

  const scalarKeys = Object.keys(rows[0]).filter((k) => k !== 'User');
  const headers = [...scalarKeys, 'userEmail', 'userName'];

  const lines = [
    headers.join(','),
    ...rows.map((r) => {
      const vals = scalarKeys.map((k) => escape((r as any)[k]));
      vals.push(escape(r.User?.email));
      vals.push(escape(r.User?.name));
      return vals.join(',');
    }),
  ];

  writeFileSync(outPath, '﻿' + lines.join('\n'));
  console.log(`Exported ${rows.length} rows to ${outPath}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
