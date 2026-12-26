'use client'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {ArrowUp, ArrowUpRight, ArrowDownRight, Phone, MapPin} from 'lucide-react'
import {useGSAP} from '@gsap/react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {Button} from '@/components/ui/button'
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs'
import {Drinks} from './drinks'
import {CafeQuiz} from './cafe-quiz'
import {cafe,categories,pair,menuPrices,menuArtwork,priceSnapshot,swiggyCombos,type MenuCategoryId} from '@/lib/menu'

const Burger3D = dynamic(
  () => import('./burger-3d').then((m) => m.Burger3D),
  {
    ssr: false,
    loading: () => (
      <div className="dish-image">
        <Image src="/images/burger.webp" width={800} height={800} alt="A paneer burger in a sesame bun" />
      </div>
    ),
  }
)

const Cheesecake3D = dynamic(
  () => import('./cheesecake-3d').then((m) => m.Cheesecake3D),
  {
    ssr: false,
    loading: () => (
      <div className="dish-image">
        <Image src="/images/cake.webp" width={800} height={800} alt="A slice of cheesecake with a caramelised biscuit" />
      </div>
    ),
  }
)

function Deferred3D({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || ready) return
    if (typeof IntersectionObserver === 'undefined') {
      queueMicrotask(() => setReady(true))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setReady(true)
          io.disconnect()
        }
      },
      { rootMargin: '500px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ready])
  return <div ref={ref} className="w-full flex justify-center">{ready ? children : fallback}</div>
}

gsap.registerPlugin(useGSAP,ScrollTrigger)

function Brand({eager = false}:{eager?:boolean}) {
  return <a className="brand" href="#drinks" aria-label="Coffeio home">
    <Image src="/images/coffeio-logo.webp" width={400} height={229} alt="Coffeio" loading={eager?'eager':'lazy'} decoding="async"/>
  </a>
}

function ExternalNote() {
  return <span className="sr-only"> (opens in a new tab)</span>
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
      ScrollTrigger.create({
        trigger: bites,
        start: ()=> reducedQuery.matches
          ? 'top ' + (header.offsetHeight + 1)
          : 'top ' + Math.max(0, stage.offsetHeight - 1),
        end:()=>ScrollTrigger.maxScroll(window)+1,
        toggleClass:{targets:header,className:'solid'},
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
      // Smooth section reveals (skip already-visible sections to avoid flash on hash loads)
      const revealGroup = (triggerEl: Element | null, items: Element[], y = 30, stagger = 0.09) => {
        if (!triggerEl || items.length === 0) return
        if (triggerEl.getBoundingClientRect().top < window.innerHeight * 0.85) return
        gsap.from(items, {
          y,
          opacity: 0,
          duration: 0.72,
          stagger,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: triggerEl, start: 'top 84%', once: true },
        })
      }
      revealGroup(bites, Array.from(root.querySelectorAll('#bites-title, #bites .dish-3d')), 34, 0.11)
      revealGroup(root.querySelector('#menu'), Array.from(root.querySelectorAll('#menu .menu-copy, #menu .menu-tabs')), 28, 0.12)
      revealGroup(root.querySelector('#quiz'), Array.from(root.querySelectorAll('#quiz .quiz-intro, #quiz .quiz-card')), 28, 0.12)
      revealGroup(root.querySelector('#visit'), Array.from(root.querySelectorAll('#visit .visit-copy > *')), 24, 0.08)

      const table = root.querySelector<HTMLElement>('.table-photo')
      const tableImg = table?.querySelector('img')
      if (table && tableImg) {
        gsap.fromTo(tableImg,{scale:1.16},{scale:1,ease:'none',scrollTrigger:{trigger:table,start:'top bottom',end:'bottom bottom',scrub:.5}})
      }
    })
    return ()=>mm.revert()
  },{scope:page})
  return <div ref={page}>
    <a className="skip" href="#menu">Skip to menu</a>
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
          {pair.map(d=> (
            <div key={d.id} className="dish dish-3d">
              <Deferred3D
                fallback={
                  <div className="dish-image">
                    <Image src={'/images/'+d.id+'.webp'} width={640} height={640} alt={d.alt} loading="lazy" decoding="async" />
                  </div>
                }
              >
                {d.id==='burger' ? <Burger3D/> : <Cheesecake3D/>}
              </Deferred3D>
              <a href="#menu" className="dish-link" onClick={()=>setTab(d.category)}>
                <h3>{d.name} <ArrowDownRight size={24} aria-hidden/></h3>
              </a>
            </div>
          ))}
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
          if (category) setTab(category.id)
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
    <footer className="flex items-center justify-between px-[5vw] py-6">
      <Brand/>
      <a className="inline-flex items-center gap-2 min-h-11 px-2 text-sm font-semibold" href="#drinks">Back to top <ArrowUp size={16} aria-hidden/></a>
    </footer>
  </div>
}
