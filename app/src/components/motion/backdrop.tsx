'use client'

/**
 * src/components/motion/backdrop.tsx — nền động của trang.
 *
 * Ba lớp chồng lên nhau, mỗi lớp làm một việc:
 *   Aurora    ba khối màu mờ trôi chậm — tạo chiều sâu
 *   GridField lưới kỹ thuật mờ dần ở rìa — tạo cảm giác bản đồ
 *   Particles các chấm sáng nối nhau khi ở gần — tạo cảm giác "hệ thống đang chạy"
 *
 * Particles vẽ bằng canvas 2D thay vì DOM. Lý do: 60 phần tử DOM cùng dịch
 * chuyển mỗi frame sẽ khiến trình duyệt phải tính lại layout liên tục. Canvas
 * chỉ vẽ pixel, không đụng tới DOM, nên chạy mượt cả trên điện thoại tầm trung.
 */

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export function Aurora({ className, intensity = 1 }: { className?: string; intensity?: number }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
      style={{ opacity: intensity }}
    >
      <div
        className="animate-aurora absolute -top-[30%] -left-[15%] h-[70vh] w-[70vh] rounded-full blur-[120px]"
        style={{ background: 'var(--aurora-1)' }}
      />
      <div
        className="animate-aurora absolute top-[10%] right-[-20%] h-[60vh] w-[60vh] rounded-full blur-[120px]"
        style={{ background: 'var(--aurora-2)', animationDelay: '-9s' }}
      />
      <div
        className="animate-aurora absolute bottom-[-25%] left-[25%] h-[55vh] w-[55vh] rounded-full blur-[130px]"
        style={{ background: 'var(--aurora-3)', animationDelay: '-17s' }}
      />
    </div>
  )
}

export function GridField({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_35%,transparent_100%)]',
        className,
      )}
    />
  )
}

type Particle = { x: number; y: number; vx: number; vy: number; r: number }

export function Particles({
  className,
  count = 56,
  linkDistance = 130,
  color = '126, 143, 255',
}: {
  className?: string
  count?: number
  linkDistance?: number
  color?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    if (prefersReduced) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let frame = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const particles: Particle[] = []
    const pointer = { x: -9999, y: -9999 }

    function resize() {
      const parent = canvas!.parentElement
      if (!parent) return
      width = parent.clientWidth
      height = parent.clientHeight
      canvas!.width = width * dpr
      canvas!.height = height * dpr
      canvas!.style.width = `${width}px`
      canvas!.style.height = `${height}px`
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function seed() {
      particles.length = 0
      // Giảm số hạt trên màn hình nhỏ: điện thoại vừa yếu hơn vừa ít chỗ hơn.
      const total = width < 640 ? Math.round(count * 0.45) : count
      for (let i = 0; i < total; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          r: Math.random() * 1.6 + 0.6,
        })
      }
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1

        // Hạt né con trỏ chuột. Chi tiết nhỏ nhưng làm trang "có phản ứng".
        const dx = p.x - pointer.x
        const dy = p.y - pointer.y
        const distance = Math.hypot(dx, dy)
        if (distance < 90 && distance > 0.001) {
          p.x += (dx / distance) * 0.9
          p.y += (dy / distance) * 0.9
        }

        ctx!.beginPath()
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx!.fillStyle = `rgba(${color}, 0.55)`
        ctx!.fill()
      }

      // Nối hai hạt ở gần nhau bằng một đường mờ dần theo khoảng cách.
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]!
          const b = particles[j]!
          const distance = Math.hypot(a.x - b.x, a.y - b.y)
          if (distance > linkDistance) continue
          ctx!.beginPath()
          ctx!.moveTo(a.x, a.y)
          ctx!.lineTo(b.x, b.y)
          ctx!.strokeStyle = `rgba(${color}, ${0.16 * (1 - distance / linkDistance)})`
          ctx!.lineWidth = 1
          ctx!.stroke()
        }
      }

      frame = requestAnimationFrame(draw)
    }

    function onPointerMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
    }
    function onPointerLeave() {
      pointer.x = -9999
      pointer.y = -9999
    }

    resize()
    seed()
    draw()

    const observer = new ResizeObserver(() => {
      resize()
      seed()
    })
    if (canvas.parentElement) observer.observe(canvas.parentElement)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerleave', onPointerLeave)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [count, linkDistance, color, prefersReduced])

  if (prefersReduced) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 opacity-70', className)}
    />
  )
}

/** Vệt sáng quét dọc, gợi cảm giác máy đang rà soát dữ liệu. */
export function ScanLine({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <div
        className="animate-scan absolute inset-x-0 h-24 opacity-40"
        style={{
          background:
            'linear-gradient(to bottom, transparent, oklch(0.72 0.15 200 / 0.35), transparent)',
        }}
      />
    </div>
  )
}
