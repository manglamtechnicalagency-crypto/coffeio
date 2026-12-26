'use client'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import {useRef, useState} from 'react'
import {ArrowUp, ArrowUpRight, ArrowDownRight, Phone, MapPin} from 'lucide-react'
import {useGSAP} from '@gsap/react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {Button} from '@/components/ui/button'
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs'
import {Drinks} from './drinks'
import {CafeQuiz} from './cafe-quiz'
import {cafe,categories,pair} from '@/lib/menu'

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

gsap.registerPlugin(useGSAP,ScrollTrigger)

function Brand({eager = false}:{eager?:boolean}) {
  return <a className="brand" href="#drinks" aria-label="Coffeio home">
    <Image src="/images/coffeio-logo.webp" width={600} height={343} alt="Coffeio" loading={eager?'eager':'lazy'}/>
  </a>
}

function ExternalNote() {
  return <span className="sr-only"> (opens in a new tab)</span>
}

export function CafePage() {
  const page = useRef<HTMLDivElement>(null)
  const [tab,setTab] = useState('Hot coffee')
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
      gsap.utils.toArray<HTMLElement>('.dish-static img', root).forEach((img,i)=>{
        if (!img.parentElement) return
        gsap.fromTo(img,{rotation:i?12:-12, yPercent:14,scale:.88},{rotation:i?-5:5,yPercent:-4,scale:1, ease:'none',
          scrollTrigger:{trigger:img.parentElement, start:'top bottom',end:'center center',scrub:true}})
      })
      const table = root.querySelector<HTMLElement>('.table-photo')
      const tableImg = table?.querySelector('img')
      if (table && tableImg) {
        gsap.fromTo(tableImg,{scale:1.16},{scale:1,ease:'none',scrollTrigger:{trigger:table,start:'top bottom',end:'bottom bottom',scrub:true}})
      }
    })
    return ()=>mm.revert()
  },{scope:page})
  return <div ref={page}>
    <a className="skip" href="#menu">Skip to menu</a>
    <header className="header">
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
          {pair.map(d=> d.id==='burger' ? (
            <div key={d.id} className="dish dish-3d">
              <Burger3D/>
              <a href="#menu" className="dish-link" onClick={()=>setTab(d.category)}>
                <h3>{d.name} <ArrowDownRight size={24} aria-hidden/></h3>
              </a>
            </div>
          ) : (
            <a key={d.id} href="#menu" className="dish dish-static" onClick={()=>setTab(d.category)}>
              <div className="dish-image"><Image src={'/images/'+d.id+'.webp'} width={800} height={800} alt={d.alt}/></div>
              <h3>{d.name} <ArrowDownRight size={24} aria-hidden/></h3>
            </a>
          ))}
        </div>
      </section>
      <section id="menu" tabIndex={-1} className="menu section-pad">
        <div className="menu-copy">
          <h2>On the <br/>menu</h2>
          <Button variant="outline" asChild><a href={cafe.menu} target="_blank" rel="noopener noreferrer">Full menu on Swiggy <ArrowUpRight aria-hidden/><ExternalNote/></a></Button>
        </div>
        <Tabs value={tab} onValueChange={setTab} className="menu-tabs">
          <TabsList aria-label="Menu categories">
            {categories.map(c=><TabsTrigger value={c.name} key={c.name}>{c.name}</TabsTrigger>)}
          </TabsList>
          {categories.map(c=><TabsContent value={c.name} key={c.name}>
            <ul>{c.items.map(item=><li key={item}>{item}</li>)}</ul>
          </TabsContent>)}
        </Tabs>
        <noscript>
          {categories.map(c=><p className="mb-4" key={c.name}><b>{c.name}: </b>{c.items.join(', ')}</p>)}
        </noscript>
      </section>
      <CafeQuiz onOpenMenuCategory={setTab}/>
      <section id="visit" className="visit">
        <div className="table-photo"><Image src="/images/table.webp" alt="Two friends sharing a latte and iced coffee at a sunlit table" fill sizes="(max-width: 759px) 100vw, 50vw"/></div>
        <div className="visit-copy">
          <h2>See you in<br/>Bikaner.</h2>
          <address className="not-italic">{cafe.address}</address>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="light"><a href={cafe.directions} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden/>Get directions<ExternalNote/></a></Button>
            <Button asChild variant="outline" className="hover:bg-paper hover:text-ink"><a href={cafe.tel}><Phone aria-hidden/>{cafe.phone}</a></Button>
          </div>
        </div>
      </section>
    </main>
    <footer className="flex items-center justify-between px-[5vw] py-6">
      <Brand/>
      <a className="inline-flex items-center gap-2 min-h-11 px-2 text-sm font-semibold" href="#drinks">Back to top <ArrowUp size={16} aria-hidden/></a>
    </footer>
  </div>
}
