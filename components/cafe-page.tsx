'use client'
import Image from 'next/image'
import {useRef, useState} from 'react'
import {ArrowUp, ArrowUpRight, ArrowDownRight, Phone, MapPin} from 'lucide-react'
import {useGSAP} from '@gsap/react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {Button} from '@/components/ui/button'
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs'
import {Drinks} from './drinks'
import {CafeQuiz} from './cafe-quiz'
import {cafe,categories,pair,menuPrices,menuArtwork,priceSnapshot,swiggyCombos,socials,type MenuCategoryId} from '@/lib/menu'

gsap.registerPlugin(useGSAP,ScrollTrigger)

function Brand({eager = false}:{eager?:boolean}) {
  return <a className="brand" href="#drinks" aria-label="Coffeio home">
    <Image src="/images/coffeio-logo.webp" width={400} height={229} alt="Coffeio" loading={eager?'eager':'lazy'} decoding="async"/>
  </a>
}

function ExternalNote() {
  return <span className="sr-only"> (opens in a new tab)</span>
}

function SocialIcon({ id }: { id: (typeof socials)[number]['id'] }) {
  if (id === 'instagram') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  )
}

export function CafePage({visitNotes}: {visitNotes: React.ReactNode}) {
  const page = useRef<HTMLDivElement>(null)
  const [tab,setTab] = useState<MenuCategoryId>('hot-coffee')
  const [section,setSection] = useState('drinks')
  useGSAP(() => {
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
        start: ()=> reducedQuery.matches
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
    sections.forEach(el=>{
      ScrollTrigger.create({
        trigger:el, start:'top 42%', end:'bottom 42%',
        onToggle:self=>{if(self.isActive) setSection(el.id)},
      })
    })
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)',()=>{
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
      const revealGroup = (triggerEl: Element | null, items: Element[], y = 18, stagger = 0.06) => {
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
      revealGroup(root.querySelector('#menu'), Array.from(root.querySelectorAll('#menu .menu-copy, #menu .menu-tabs')), 18, 0.07)
      revealGroup(root.querySelector('#quiz'), Array.from(root.querySelectorAll('#quiz .quiz-intro, #quiz .quiz-card')), 18, 0.07)
      revealGroup(root.querySelector('#visit'), Array.from(root.querySelectorAll('#visit .visit-copy > *')), 16, 0.05)

      const table = root.querySelector<HTMLElement>('.table-photo')
      const tableImg = table?.querySelector('img')
      if (table && tableImg) {
        gsap.fromTo(tableImg,{scale:1.16},{scale:1,ease:'none',scrollTrigger:{trigger:table,start:'top bottom',end:'bottom bottom',scrub:.5}})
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
    return ()=>mm.revert()
  },{scope:page})
  return <div ref={page}>
    <a className="skip" href="#menu" tabIndex={0}>Skip to menu</a>
    <header className="header">
      <div className="scroll-progress" aria-hidden="true"/>
      <Brand eager/>
      <nav aria-label="Main navigation">
        <a href="#drinks" aria-current={section==='drinks'?'location':undefined}>Drinks</a>
        <a href="#menu" aria-current={section==='menu'?'location':undefined}>View menu</a>
        <a href="#quiz" aria-current={section==='quiz'?'location':undefined}>Quiz</a>
        <a href="#visit" aria-current={section==='visit'?'location':undefined}>Visit us</a>
      </nav>
      <Button asChild size="small"><a href={cafe.order} target="_blank" rel="noopener noreferrer">Order online <ArrowUpRight aria-hidden/><ExternalNote/></a></Button>
    </header>
    <main>
      <Drinks/>
      <section className="bites section-pad" id="bites" aria-labelledby="bites-title">
        <h2 id="bites-title">Something <em>to eat?</em></h2>
        <div className="pair">
          {pair.map((d)=> {
            const categoryLabel = categories.find(c => c.id === d.category)?.name ?? d.category
            return (
              <article key={d.id} className="dish">
                <a href="#menu" className="dish-card" onClick={()=>setTab(d.category)}>
                  <div className={`dish-stage dish-stage--${d.id}`}>
                    <span className="dish-glare" aria-hidden="true"/>
                    <span className="dish-shadow" aria-hidden="true"/>
                    <Image src={`/images/${d.id}.webp`} width={640} height={640} alt={d.alt} loading="lazy" decoding="async" sizes="(max-width: 759px) 84vw, (max-width: 1280px) 42vw, 460px" />
                  </div>
                  <div className="dish-caption">
                    <div className="dish-meta">
                      <span className="dish-category">{categoryLabel}</span>
                      <h3>{d.name}</h3>
                    </div>
                    <span className="dish-arrow" aria-hidden="true">
                      <ArrowDownRight size={20} strokeWidth={2.2}/>
                    </span>
                  </div>
                </a>
              </article>
            )
          })}
        </div>
      </section>
      <section id="menu" aria-labelledby="menu-title" tabIndex={-1} className="menu section-pad">
        <div className="menu-copy">
          <h2 id="menu-title">On the <br/>menu</h2>
          <p className="menu-source">Swiggy delivery prices for JNV Colony, Bikaner.<br/>Checked <time dateTime={priceSnapshot.date}>{priceSnapshot.label}</time>. In-store prices, availability and checkout fees may differ.</p>
          <Button variant="outline" asChild><a href={cafe.menu} target="_blank" rel="noopener noreferrer">Full menu on Swiggy <ArrowUpRight aria-hidden/><ExternalNote/></a></Button>
        </div>
        <Tabs value={tab} onValueChange={value => {
          const category = categories.find(c => c.id === value)
          if (category) {
            setTab(category.id)
            requestAnimationFrame(() => ScrollTrigger.refresh())
          }
        }} className="menu-tabs">
          <TabsList aria-label="Menu categories">
            {categories.map(c=><TabsTrigger value={c.id} key={c.id}>{c.name}</TabsTrigger>)}
          </TabsList>
          {categories.map(c=><TabsContent value={c.id} key={c.id}>
            <ul className="menu-items">{c.items.map(item=>{
              const art = menuArtwork[item]
              return <li key={item} className={art ? 'menu-item-pictured' : undefined}>
                <span className={art ? 'menu-item-name menu-item-with-photo' : 'menu-item-name'}>
                  {art && <span className={`menu-artwork menu-artwork--${art.tone}`}>
                    <Image src={art.src} alt={art.alt} width={200} height={200} loading="lazy" decoding="async"/>
                  </span>}
                  <span>{item}</span>
                </span>
                {menuPrices[item] !== null
                  ? <span className="menu-price">₹{menuPrices[item]}</span>
                  : <a className="menu-availability" href={cafe.tel} aria-label={`Call Coffeio to check availability of ${item}`}>Check availability</a>}
              </li>
            })}</ul>
          </TabsContent>)}
        </Tabs>
        <noscript>
          {categories.map(c=><p className="mb-4" key={c.id}><b>{c.name}: </b>{c.items.map(item => `${item} (${menuPrices[item] === null ? 'check availability' : '₹' + menuPrices[item]})`).join(', ')}</p>)}
        </noscript>
        <section className="delivery-offers" aria-labelledby="delivery-title">
          <div className="delivery-intro">
            <h3 id="delivery-title">Order &amp; offers</h3>
            <p>Compare both apps for your address. Coupons and savings depend on your basket and account; check the final total before ordering.</p>
          </div>
          <div className="delivery-options">
            <article className="delivery-option">
              <h4>Swiggy</h4>
              <p>Listed burger-and-drink combos:</p>
              <ul className="delivery-combos">{swiggyCombos.map(combo => <li key={combo.name}>
                <span>{combo.name}</span><strong>₹{combo.price}</strong>
              </li>)}</ul>
              <a className="delivery-link" href={cafe.menu} target="_blank" rel="noopener noreferrer">Check offers on Swiggy <ArrowUpRight aria-hidden/><ExternalNote/></a>
            </article>
            <article className="delivery-option">
              <h4>Zomato</h4>
              <p>Open Coffeio on Zomato to see the offers available for your order. No fixed discount is listed here.</p>
              <a className="delivery-link" href={cafe.zomato} target="_blank" rel="noopener noreferrer">Check offers on Zomato <ArrowUpRight aria-hidden/><ExternalNote/></a>
            </article>
          </div>
        </section>
      </section>
      <CafeQuiz onOpenMenuCategory={setTab}/>
      <section id="visit" className="visit">
        <div className="table-photo"><Image src="/images/table.webp" alt="Two friends sharing a latte and iced coffee at a sunlit table" fill loading="lazy" decoding="async" sizes="(max-width: 759px) 100vw, 50vw"/></div>
        <div className="visit-copy">
          <h2>See you in<br/>Bikaner.</h2>
          <address className="not-italic">{cafe.address}</address>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="light"><a href={cafe.directions} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden/>Get directions<ExternalNote/></a></Button>
            <Button asChild variant="outline" className="hover:bg-paper hover:text-ink"><a href={cafe.tel}><Phone aria-hidden/>{cafe.phone}</a></Button>
          </div>
        </div>
      </section>
      {visitNotes}
    </main>
    <footer className="site-footer">
      <Brand/>
      <nav className="footer-socials" aria-label="Social media">
        {socials.map(social => (
          <a
            key={social.id}
            className="footer-social-link"
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${social.label} — ${social.handle}`}
          >
            <SocialIcon id={social.id}/>
            <span>{social.handle}</span>
            <ArrowUpRight size={14} aria-hidden/>
            <ExternalNote/>
          </a>
        ))}
      </nav>
      <a className="footer-top" href="#drinks">Back to top <ArrowUp size={16} aria-hidden/></a>
    </footer>
  </div>
}
