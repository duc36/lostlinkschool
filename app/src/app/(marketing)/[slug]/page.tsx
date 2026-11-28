/**
 * src/app/(marketing)/[slug]/page.tsx — bốn trang nội dung tĩnh.
 *
 * Một file page duy nhất phục vụ `/gioi-thieu`, `/huong-dan`, `/quy-dinh` và
 * `/rieng-tu`. Nội dung nằm ở `src/config/static-pages.ts`.
 *
 * `generateStaticParams` liệt kê sẵn bốn đường dẫn để Next.js dựng HTML tại
 * lúc build. Bốn trang này không đọc database, không phụ thuộc người dùng, nên
 * chúng được phục vụ như file tĩnh — nhanh nhất có thể, và không tốn một truy
 * vấn nào.
 *
 * `dynamicParams = false` khiến mọi slug lạ trả về 404 thay vì render một trang
 * rỗng. Không có nó, `/gioi-thieuu` sẽ trả về HTTP 200 với nội dung trống.
 */

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, ArrowRight, CheckCircle2, Info } from 'lucide-react'
import { STATIC_PAGES, getStaticPage } from '@/config/static-pages'
import { formatDate } from '@/lib/format'
import { Container, SectionHeading } from '@/components/ui/primitives'
import { Reveal } from '@/components/motion/reveal'
import { Aurora } from '@/components/motion/backdrop'
import { cn } from '@/lib/utils'

export const dynamicParams = false

export function generateStaticParams() {
  return STATIC_PAGES.map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const page = getStaticPage(slug)
  if (!page) return {}
  return { title: page.title, description: page.lead }
}

const CALLOUT_STYLES = {
  info: {
    className: 'border-brand-500/30 bg-brand-500/8',
    icon: Info,
    iconClass: 'text-brand-300',
  },
  warn: {
    className: 'border-amber-500/30 bg-amber-500/8',
    icon: AlertTriangle,
    iconClass: 'text-amber-300',
  },
  good: {
    className: 'border-emerald-500/30 bg-emerald-500/8',
    icon: CheckCircle2,
    iconClass: 'text-emerald-300',
  },
} as const

export default async function StaticContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = getStaticPage(slug)
  if (!page) notFound()

  const others = STATIC_PAGES.filter((p) => p.slug !== slug)

  return (
    <>
      <section className="relative overflow-hidden py-16 sm:py-20">
        <Aurora intensity={0.55} />
        <Container size="narrow" className="relative">
          <SectionHeading
            level={1}
            eyebrow={page.eyebrow}
            title={page.title}
            description={page.lead}
          />
          <p className="mt-6 text-xs text-[var(--fg-subtle)]">
            Cập nhật lần cuối: {formatDate(page.updatedAt)}
          </p>
        </Container>
      </section>

      <Container size="narrow" className="pb-20">
        <div className="space-y-12">
          {page.sections.map((section, index) => (
            <Reveal key={section.heading} delay={index * 0.04}>
              <section className="space-y-4">
                <h2 className="text-xl font-bold sm:text-2xl">{section.heading}</h2>

                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph} className="leading-relaxed text-[var(--fg-muted)]">
                    {paragraph}
                  </p>
                ))}

                {section.numbered && (
                  <ol className="space-y-3">
                    {section.numbered.map((item, itemIndex) => (
                      <li key={item} className="flex gap-3.5">
                        <span className="from-brand-600 to-aqua-500 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br font-mono text-xs font-bold text-white">
                          {itemIndex + 1}
                        </span>
                        <span className="leading-relaxed text-[var(--fg-muted)]">{item}</span>
                      </li>
                    ))}
                  </ol>
                )}

                {section.list && (
                  <ul className="space-y-2.5">
                    {section.list.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span className="bg-brand-400 mt-2.5 size-1.5 shrink-0 rounded-full" />
                        <span className="leading-relaxed text-[var(--fg-muted)]">{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {section.callout && (
                  <div
                    className={cn(
                      'flex items-start gap-3.5 rounded-2xl border px-5 py-4',
                      CALLOUT_STYLES[section.callout.tone].className,
                    )}
                  >
                    {(() => {
                      const Icon = CALLOUT_STYLES[section.callout.tone].icon
                      return (
                        <Icon
                          className={cn(
                            'mt-0.5 size-5 shrink-0',
                            CALLOUT_STYLES[section.callout.tone].iconClass,
                          )}
                        />
                      )
                    })()}
                    <p className="text-sm leading-relaxed">{section.callout.text}</p>
                  </div>
                )}
              </section>
            </Reveal>
          ))}
        </div>

        <nav className="mt-16 border-t border-[var(--border)] pt-8" aria-label="Trang liên quan">
          <p className="text-xs font-semibold tracking-[0.18em] text-[var(--fg-subtle)] uppercase">
            Đọc tiếp
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {others.map((other) => (
              <li key={other.slug}>
                <Link
                  href={`/${other.slug}`}
                  className="glass glass-hover group flex h-full flex-col gap-2 rounded-2xl p-5"
                >
                  <p className="text-aqua-400 text-xs font-semibold uppercase">{other.eyebrow}</p>
                  <p className="font-semibold">{other.title}</p>
                  <span className="text-brand-400 mt-auto flex items-center gap-1.5 pt-2 text-sm">
                    Mở
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </>
  )
}
