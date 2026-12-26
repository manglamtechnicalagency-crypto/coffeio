'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="min-h-svh flex flex-col items-center justify-center px-6 py-16 text-center bg-paper text-ink">
      <Link href="/" className="brand mb-8" aria-label="Coffeio home">
        <Image src="/images/coffeio-logo.webp" width={600} height={343} alt="Coffeio" loading="eager" />
      </Link>
      <h1 className="font-display font-extrabold text-[clamp(36px,6vw,76px)] leading-[0.98] tracking-[-0.03em] mb-4">
        Something went wrong.
      </h1>
      <p className="max-w-[40ch] text-base md:text-lg mb-8 opacity-85">
        We hit a snag loading this page. Try again or head back to the homepage.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href="/">Back to Coffeio</Link>
        </Button>
      </div>
    </main>
  )
}
