/**
 * GET /api/site-info
 *
 * 站点合规信息端点 - 前端关于页 / 落地页底栏读这里展示备案号、公司主体、数据驻留声明等。
 * 部署时通过环境变量注入：
 *   - COMPANY_NAME              营业执照公司全称
 *   - ICP_NUMBER                ICP 备案号（如 浙ICP备2026xxxxxxx号-1）
 *   - PUBLIC_SECURITY_NUMBER    公安备案号（如 浙公网安备 33010xxxxxxxxxx 号）
 *   - DATA_RESIDENCY_CN         "true" 表示用户数据驻留中国境内（PIPL 合规）
 *
 * 海外版部署不设这些环境变量 → 自动 region=overseas，备案号字段 null。
 */
import { Router } from 'express'

const router = Router()

router.get('/', (_req, res) => {
  res.json({
    region: process.env.VITE_APP_REGION || (process.env.ICP_NUMBER ? 'cn' : 'overseas'),
    company: {
      name: process.env.COMPANY_NAME || null,
    },
    icp: {
      number: process.env.ICP_NUMBER || null,
      publicSecurityNumber: process.env.PUBLIC_SECURITY_NUMBER || null,
    },
    dataResidencyCn: process.env.DATA_RESIDENCY_CN === 'true',
  })
})

export default router
