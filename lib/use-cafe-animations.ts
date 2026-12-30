'use client'

import type { RefObject } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export function useCafeAnimations(
  page: RefObject<HTMLDivElement | null>,
  onSectionChange: (id: string) => void,
) {
  useGSAP(
    () => {
      const root = page.current
      if (!root) return
      const header = root.querySelector<HTMLElement>('header')
      const stage = root.querySelector<HTMLElement>('.stage')
      const bites = root.querySelector<HTMLElement>('#bites')
      const sections = root.querySelectorAll<HTMLElement>('main > section')
      if (header && stage && bites) {
        const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        const setSolid = (on: boolean) => header.classList.toggle('solid', on)
        ScrollTrigger.create({
          trigger: bites,
          start: () =>
            reducedQuery.matches
              ? 'top ' + (header.offsetHeight + 1)
              : 'top ' + Math.max(0, stage.offsetHeight - 1),
          end: 'max',
          onEnter: () => setSolid(true),
          onLeave: () => setSolid(true),
          onEnterBack: () => setSolid(true),
          onLeaveBack: () => setSolid(false),
          onRefresh: (self) => setSolid(self.scroll() >= self.start),
        })
      }
      sections.forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 42%',
          end: 'bottom 42%',
          onToggle: (self) => {
            if (self.isActive) onSectionChange(el.id)
          },
        })
      })
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Top scroll progress hairline
        const progress = root.querySelector<HTMLElement>('.scroll-progress')
        if (progress) {
          gsap.to(progress, {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.2 },
          })
        }
        // Smooth section reveals (snappy so fast jumps never briefly look blank)
        const revealGroup = (
          triggerEl: Element | null,
          items: Element[],
          y = 18,
          stagger = 0.06,
        ) => {
          if (!triggerEl || items.length === 0) return
          if (triggerEl.getBoundingClientRect().top < window.innerHeight * 0.9) return
          gsap.from(items, {
            y,
            opacity: 0,
            duration: 0.45,
            stagger,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: triggerEl, start: 'top 92%', once: true },
          })
        }
        revealGroup(bites, Array.from(root.querySelectorAll('#bites-title, #bites .dish')), 20, 0.08)
        revealGroup(
          root.querySelector('#menu'),
          Array.from(root.querySelectorAll('#menu .menu-copy, #menu .menu-tabs')),
          18,
          0.07,
        )
        revealGroup(
          root.querySelector('#quiz'),
          Array.from(root.querySelectorAll('#quiz .quiz-intro, #quiz .quiz-card')),
          18,
          0.07,
        )
        revealGroup(
          root.querySelector('#visit'),
          Array.from(root.querySelectorAll('#visit .visit-copy > *')),
          16,
          0.05,
        )

        const table = root.querySelector<HTMLElement>('.table-photo')
        const tableImg = table?.querySelector('img')
        if (table && tableImg) {
          gsap.fromTo(
            tableImg,
            { scale: 1.16 },
            {
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: table, start: 'top bottom', end: 'bottom bottom', scrub: 0.5 },
            },
          )
        }
      })
      mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
        const cleanups: Array<() => void> = []
        const cards = root.querySelectorAll<HTMLElement>('#bites .dish-card')
        cards.forEach((card) => {
          const img = card.querySelector<HTMLElement>('.dish-stage img')
          const shadow = card.querySelector<HTMLElement>('.dish-shadow')
          const glare = card.querySelector<HTMLElement>('.dish-glare')
          const arrow = card.querySelector<HTMLElement>('.dish-arrow')
          if (!img) return

          gsap.set(card, { transformPerspective: 950, transformOrigin: '50% 50%', willChange: 'transform' })
          gsap.set(img, { transformOrigin: '50% 60%', willChange: 'transform' })

          let lastX = 0
          let lastT = 0
          let hovering = false

          const onEnter = (e: PointerEvent) => {
            hovering = true
            lastX = e.clientX
            lastT = performance.now()
            card.classList.add('is-tilting')
            gsap.to(img, { scale: 1.07, duration: 0.56, ease: 'back.out(1.4)', overwrite: 'auto' })
            if (shadow) gsap.to(shadow, { scale: 0.85, opacity: 0.58, duration: 0.5, ease: 'power3.out', overwrite: 'auto' })
            if (glare) gsap.to(glare, { opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })
          }

          const onMove = (e: PointerEvent) => {
            if (!hovering) return
            const rect = card.getBoundingClientRect()
            if (!rect.width || !rect.height) return
            const nx = gsap.utils.clamp(-0.5, 0.5, (e.clientX - rect.left) / rect.width - 0.5)
            const ny = gsap.utils.clamp(-0.5, 0.5, (e.clientY - rect.top) / rect.height - 0.5)
            const now = performance.now()
            const dt = Math.max(8, now - lastT)
            const vx = gsap.utils.clamp(-1.8, 1.8, (e.clientX - lastX) / dt)
            lastX = e.clientX
            lastT = now

            gsap.to(card, {
              x: nx * 10,
              y: ny * 8 - 6,
              rotateX: -ny * 9,
              rotateY: nx * 9,
              duration: 0.46,
              ease: 'power3.out',
              overwrite: 'auto',
            })
            gsap.to(img, {
              x: nx * 20,
              y: ny * 14 - 8,
              rotation: gsap.utils.clamp(-7, 7, nx * 5 + vx * 2.8),
              duration: 0.62,
              ease: 'power3.out',
              overwrite: 'auto',
            })
            if (shadow) {
              gsap.to(shadow, { x: -nx * 10, duration: 0.68, ease: 'power3.out', overwrite: 'auto' })
            }
            if (glare) {
              gsap.to(glare, { xPercent: nx * 56, yPercent: ny * 48, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })
            }
            if (arrow) {
              gsap.to(arrow, { x: nx * 8 + 2, y: ny * 6 + 2, duration: 0.42, ease: 'power3.out', overwrite: 'auto' })
            }
          }

          const onLeave = () => {
            hovering = false
            card.classList.remove('is-tilting')
            gsap.to(card, { x: 0, y: 0, rotateX: 0, rotateY: 0, duration: 0.85, ease: 'elastic.out(1, 0.7)', overwrite: 'auto' })
            gsap.to(img, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.98, ease: 'elastic.out(1, 0.56)', overwrite: 'auto' })
            if (shadow) gsap.to(shadow, { x: 0, scale: 1, opacity: 1, duration: 0.78, ease: 'power3.out', overwrite: 'auto' })
            if (glare) gsap.to(glare, { xPercent: 0, yPercent: 0, opacity: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' })
            if (arrow) gsap.to(arrow, { x: 0, y: 0, duration: 0.62, ease: 'power3.out', overwrite: 'auto' })
          }

          card.addEventListener('pointerenter', onEnter)
          card.addEventListener('pointermove', onMove)
          card.addEventListener('pointerleave', onLeave)
          card.addEventListener('pointercancel', onLeave)
          cleanups.push(() => {
            card.removeEventListener('pointerenter', onEnter)
            card.removeEventListener('pointermove', onMove)
            card.removeEventListener('pointerleave', onLeave)
            card.removeEventListener('pointercancel', onLeave)
            card.classList.remove('is-tilting')
            gsap.set([card, img, shadow, glare, arrow].filter(Boolean), { clearProps: 'transform,opacity,willChange' })
          })
        })
        return () => cleanups.forEach((fn) => fn())
      })
      return () => mm.revert()
    },
    { scope: page },
  )
}
