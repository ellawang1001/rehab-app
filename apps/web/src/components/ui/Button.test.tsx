import { describe, it, expect, vi } from 'vitest'
import { Button } from '@/components/ui/Button'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

describe('Button', () => {
  it('渲染按钮文本', () => {
    render(<Button>点击我</Button>)
    expect(screen.getByText('点击我')).toBeInTheDocument()
  })

  it('触发点击事件', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    render(<Button onClick={handleClick}>点击</Button>)
    await user.click(screen.getByText('点击'))
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('禁用状态', () => {
    render(<Button disabled>禁用</Button>)
    expect(screen.getByText('禁用')).toBeDisabled()
  })

  it('支持不同的变体', () => {
    const { container, rerender } = render(<Button variant="default">默认</Button>)
    expect(container.firstChild).toHaveClass('bg-gradient-to-r from-purple-500 to-indigo-500')

    rerender(<Button variant="destructive">危险</Button>)
    expect(container.firstChild).toHaveClass('bg-gradient-to-r from-red-500 to-red-600')

    rerender(<Button variant="outline">边框</Button>)
    expect(container.firstChild).toHaveClass('border-border')
  })

  it('支持不同的尺寸', () => {
    const { container, rerender } = render(<Button size="default">默认</Button>)
    expect(container.firstChild).toHaveClass('h-9')

    rerender(<Button size="sm">小</Button>)
    expect(container.firstChild).toHaveClass('h-8')

    rerender(<Button size="lg">大</Button>)
    expect(container.firstChild).toHaveClass('h-11')
  })
})
