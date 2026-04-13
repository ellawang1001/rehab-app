import React, { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useRomCompareData } from '@/hooks/useRomMeasurements'
import { useUserPlans } from '@/hooks/useUserPlans'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'

interface RomComparePageProps {
  planId?: string
}

export default function RomComparePage({ planId: planIdProp }: RomComparePageProps) {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // 获取用户计划列表
  const { data: userPlans } = useUserPlans({ status: 'all', planType: 'REHAB' })

  // 选中的计划
  const [selectedPlanId, setSelectedPlanId] = React.useState<string>(planIdProp || '')

  // 当 planIdProp 变化时更新
  React.useEffect(() => {
    if (planIdProp) {
      setSelectedPlanId(planIdProp)
    }
  }, [planIdProp])

  // 获取 ROM 对比数据
  const { data: compareData, isLoading } = useRomCompareData(selectedPlanId)

  // 获取当前用户的语言偏好（用于显示标准数据图片）
  const currentLang = i18n.language || 'zh'
  const isZh = currentLang.startsWith('zh')

  // 按周组织数据
  const organizedByWeek = useMemo(() => {
    if (!compareData?.organizedData) return {}
    const weeks: Record<number, any[]> = {}
    for (const item of compareData.organizedData) {
      if (!weeks[item.week]) {
        weeks[item.week] = []
      }
      weeks[item.week].push(item)
    }
    return weeks
  }, [compareData])

  // 获取身体部位翻译
  const getBodyPartLabel = (bodyPart: string) => {
    const labels: Record<string, string> = {
      SHOULDER: t('bodyPart.shoulder'),
      KNEE: t('bodyPart.knee'),
      HIP: t('bodyPart.hip'),
      ANKLE: t('bodyPart.ankle'),
      ELBOW: t('bodyPart.elbow'),
      WRIST: t('bodyPart.wrist'),
    }
    return labels[bodyPart] || bodyPart
  }

  // 获取身体部位的 ROM 项目配置（用于过滤历史数据）
  const getRomItemsForBodyPart = (bodyPart: string): string[] => {
    switch (bodyPart) {
      case 'SHOULDER':
        return ['前屈', '外展', '外旋']
      case 'KNEE':
        return ['屈曲', '伸直']
      case 'HIP':
        return ['屈曲', '外展', '内收', '外旋', '内旋']
      case 'ANKLE':
        return ['背屈', '跖屈']
      case 'ELBOW':
        return ['屈曲', '伸直']
      case 'WRIST':
        return ['屈曲', '伸直', '桡偏', '尺偏']
      default:
        return []
    }
  }

  // 显示标准数据图片
  const standardImage = compareData?.standardImage

  const getItemLabel = (name: string) => {
    const labels: Record<string, string> = {
      '前屈': isZh ? '前屈' : 'Flexion',
      '外展': isZh ? '外展' : 'Abduction',
      '外旋': isZh ? '外旋' : 'Ext Rotation',
      '内旋': isZh ? '内旋' : 'Int Rotation',
      '屈曲': isZh ? '屈曲' : 'Flexion',
      '伸直': isZh ? '伸直' : 'Extension',
      '内收': isZh ? '内收' : 'Adduction',
      '背屈': isZh ? '背屈' : 'Dorsiflexion',
      '跖屈': isZh ? '跖屈' : 'Plantarflexion',
      '桡偏': isZh ? '桡偏' : 'Radial Deviation',
      '尺偏': isZh ? '尺偏' : 'Ulnar Deviation',
      '活动度': isZh ? '活动度' : 'ROM',
    }
    return labels[name] || name
  }

  // 动态提取所有身体部位和项目（按出现顺序）
  const bodyPartColumns = useMemo(() => {
    if (!compareData?.organizedData) return []
    const partItems: { bodyPart: string; items: { name: string; label: string }[] }[] = []
    const seen = new Set<string>()
    for (const item of compareData.organizedData) {
      if (!seen.has(item.bodyPart)) {
        seen.add(item.bodyPart)
        const itemNames = Object.keys(item.items || {})
        partItems.push({
          bodyPart: item.bodyPart,
          items: itemNames.map(name => ({
            name,
            label: getItemLabel(name),
          })),
        })
      }
    }
    return partItems
  }, [compareData])

  // 将数据转换成表格格式（按周数组织，每个部位一行）
  const tableData = useMemo(() => {
    if (!compareData?.organizedData) return []

    // 按周数分组
    const weekMap: Record<number, Record<string, Record<string, { value: number; notes: string | null }>>> = {}

    for (const item of compareData.organizedData) {
      if (!weekMap[item.week]) {
        weekMap[item.week] = {}
      }
      weekMap[item.week][item.bodyPart] = item.items
    }

    // 转换成数组并排序
    return Object.entries(weekMap)
      .map(([week, bodyParts]) => ({
        week: parseInt(week),
        bodyParts,
      }))
      .sort((a, b) => a.week - b.week)
  }, [compareData])

  // 获取特定周和部位的 ROM 值
  const getRomValue = (week: number, bodyPart: string, itemName: string) => {
    const weekData = tableData.find(w => w.week === week)
    if (!weekData) return null
    const bodyPartData = weekData.bodyParts[bodyPart as keyof typeof weekData.bodyParts]
    if (!bodyPartData) return null
    const item = bodyPartData[itemName as keyof typeof bodyPartData]
    return item ? item.value : null
  }

  return (
    <div className="space-y-4">
      {/* ROM 数据对比 - 表格格式（用户数据） */}
      {tableData && tableData.length > 0 ? (
        <Card className="bg-white border-gray-200 overflow-hidden">
          <CardHeader className="py-3 bg-gradient-to-r from-blue-50 to-blue-100 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="text-blue-500">📈</span>
              {isZh ? '我的 ROM 恢复数据' : 'My ROM Progress'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-700 border-b sticky left-0 bg-gray-50 z-10">{isZh ? '周数' : 'Week'}</th>
                    {bodyPartColumns.map((col) =>
                      col.items.map((item, i) => (
                        <th key={`${col.bodyPart}-${i}`} className="px-4 py-3 text-center font-medium text-gray-700 border-b">
                          {item.label}
                          <div className="text-xs text-gray-500 font-normal">({getBodyPartLabel(col.bodyPart)})</div>
                        </th>
                      ))
                    )}
                  </tr>
                </thead>
                <tbody>
                  {tableData.map((row, index) => (
                    <tr key={row.week} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-4 py-3 font-medium text-gray-900 border-b sticky left-0 z-10 bg-inherit">
                        {isZh ? `第${row.week}周` : `Week ${row.week}`}
                      </td>
                      {bodyPartColumns.map((col) =>
                        col.items.map((item, i) => {
                          const bpData = row.bodyParts[col.bodyPart] as Record<string, { value: number; notes: string | null }> | undefined
                          const value = bpData?.[item.name]?.value
                          return (
                            <td key={`${col.bodyPart}-${i}`} className="px-4 py-3 text-center border-b">
                              {value ? (
                                <span className="text-blue-600 font-semibold">{value}°</span>
                              ) : (
                                <span className="text-gray-300">-</span>
                              )}
                            </td>
                          )
                        })
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-white border-gray-200">
          <CardContent className="py-12 text-center text-muted-foreground">
            {t('rom.noData')}
          </CardContent>
        </Card>
      )}

      {/* 标准数据参考区域 */}
      {standardImage && (
        <Card className="bg-white border-gray-200">
          <CardHeader className="py-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="text-green-500">📊</span>
              {isZh ? '标准 ROM 数据参考' : 'Standard ROM Reference'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center">
              <img
                src={standardImage}
                alt={isZh ? '标准 ROM 数据图' : 'Standard ROM Chart'}
                className="max-w-full h-auto max-h-96 rounded-lg border border-gray-200"
              />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
