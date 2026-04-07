import React from 'react'
import DatePicker, { registerLocale } from 'react-datepicker'
import { zhCN, enUS } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { toLocalDateStr } from '@/lib/timezone'

import 'react-datepicker/dist/react-datepicker.css'

interface DatePickerProps {
  value?: string
  onChange: (date: string) => void
  maxDate?: Date
  minDate?: Date
  className?: string
  language: 'zh' | 'en'
  placeholder?: string
}

// 注册语言
registerLocale('zh-CN', zhCN)
registerLocale('en-US', enUS)

export const DatePickerComponent: React.FC<DatePickerProps> = ({
  value,
  onChange,
  maxDate,
  minDate,
  className,
  language,
  placeholder,
}) => {
  const selectedDate = value ? new Date(value) : undefined
  const locale = language === 'zh' ? 'zh-CN' : 'en-US'

  return (
    <DatePicker
      selected={selectedDate}
      onChange={(date: Date | null) => {
        if (date) {
          onChange(toLocalDateStr(date))
        } else {
          onChange('')
        }
      }}
      locale={locale}
      maxDate={maxDate}
      minDate={minDate}
      dateFormat={language === 'zh' ? 'yyyy 年 MM 月 dd 日' : 'MMMM dd, yyyy'}
      placeholderText={placeholder}
      className={cn(
        'w-full px-3 py-2 border border-input rounded-md bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
        className
      )}
      popperPlacement="bottom-start"
    />
  )
}
