import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'Page not found | Coffeio',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="min-h-svh flex flex-col items-center justify-center px-6 py-16 text-center bg-paper text-ink">
      <Link href="/" className="brand mb-8" aria-label="Coffeio home">
        <Image src="/images/coffeio-logo.webp" width={600} height={343} alt="Coffeio" loading="eager" />
      </Link>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] mb-3">404</p>
      <h1 className="font-display font-extrabold text-[clamp(40px,7vw,92px)] leading-[0.95] tracking-[-0.03em] mb-5">
        Spilled this page.
      </h1>
      <p className="max-w-[40ch] text-base md:text-lg mb-8 opacity-85">
        The link you followed doesn’t exist. Head back for coffee, cold drinks, food and desserts in Bikaner.
      </p>
      <Button asChild>
        <Link href="/">Back to Coffeio</Link>
      </Button>
    </main>
  )
}
