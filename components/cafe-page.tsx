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
import {cafe,categories,pair} from '@/lib/menu'

gsap.registerPlugin(useGSAP,ScrollTrigger)

function Brand() {
  return <a tabIndex={0} className="brand" href="#drinks" aria-label="Coffeio home">
    <Image src="/images/coffeio-logo.webp" width={600} height={343} alt="Coffeio" loading="eager"/>
  </a>
}

export function CafePage() {
  const page = useRef<HTMLDivElement>(null)
  const [tab,setTab] = useState('Hot coffee')
  const [section,setSection] = useState('drinks')
  useGSAP(() => {
    const root = page.current!
    const header = root.querySelector('header')!
    const stage = root.querySelector<HTMLElement>('.stage')!
    const sections = root.querySelectorAll<HTMLElement>('main > section')
    ScrollTrigger.create({
      trigger: root.querySelector('#bites'),
      start: ()=>'top '+(stage.offsetHeight - 1),
      end:()=>ScrollTrigger.maxScroll(window)+1,
      toggleClass:{targets:header,className:'solid'},
    })
    sections.forEach(el=>{
      ScrollTrigger.create({
        trigger:el, start:'top 42%', end:'bottom 42%',
        onToggle:self=>{if(self.isActive) setSection(el.id)},
      })
    })
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)',()=>{
      gsap.utils.toArray<HTMLElement>('.dish img', root).forEach((img,i)=>{
        gsap.fromTo(img,{rotation:i?12:-12, yPercent:14,scale:.88},{rotation:i?-5:5,yPercent:-4,scale:1, ease:'none',
          scrollTrigger:{trigger:img.parentElement, start:'top bottom',end:'center center',scrub:true}})
      })
      const table = root.querySelector('.table-photo')!
      gsap.fromTo(table.querySelector('img'),{scale:1.16},{scale:1,ease:'none',scrollTrigger:{trigger:table,start:'top bottom',end:'bottom bottom',scrub:true}})
    })
    return ()=>mm.revert()
  },{scope:page})
  return <div ref={page}>
    <a tabIndex={0} className="skip" href="#menu">Skip to menu</a>
    <header className="header">
      <Brand/>
      <nav aria-label="Main navigation">
        <a tabIndex={0} href="#drinks" aria-current={section==='drinks'?'location':undefined}>Drinks</a>
        <a tabIndex={0} href="#menu" aria-current={section==='menu'?'location':undefined}>View menu</a>
        <a tabIndex={0} href="#visit" aria-current={section==='visit'?'location':undefined}>Visit us</a>
      </nav>
      <Button asChild size="small"><a tabIndex={0} href={cafe.order}>Order online <ArrowUpRight/></a></Button>
    </header>
    <main>
      <Drinks/>
      <section className="bites section-pad" id="bites" aria-labelledby="bites-title">
        <h2 id="bites-title">Something <em>to eat?</em></h2>
        <div className="pair">
          {pair.map(d=><a tabIndex={0} key={d.id} href="#menu" className="dish" onClick={()=>setTab(d.category)}>
            <div className="dish-image"><Image src={'/images/'+d.id+'.webp'} width={1000} height={1000} alt={d.alt}/></div>
            <h3>{d.name} <ArrowDownRight size={24} aria-hidden/></h3>
          </a>)}
        </div>
      </section>
      <section id="menu" tabIndex={-1} className="menu section-pad">
        <div className="menu-copy">
          <h2>On the <br/>menu</h2>
          <Button variant="outline" asChild><a tabIndex={0} href={cafe.menu}>Full menu on Swiggy <ArrowUpRight/></a></Button>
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
          <style>{'.track{height:auto}.stage{position:relative}.pager,button.scroll-cue,.menu-tabs{display:none}.header{background:var(--color-paper)}'}</style>
          {categories.map(c=><p className="mb-4" key={c.name}><b>{c.name}: </b>{c.items.join(', ')}</p>)}
        </noscript>
      </section>
      <section id="visit" className="visit">
        <div className="table-photo"><Image src="/images/table.webp" alt="Two friends sharing a latte and iced coffee at a sunlit table" fill sizes="(max-width: 760px) 100vw, 50vw"/></div>
        <div className="visit-copy">
          <h2>See you in<br/>Bikaner.</h2>
          <address className="not-italic">{cafe.address}</address>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="light"><a tabIndex={0} href={cafe.directions}><MapPin/>Get directions</a></Button>
            <Button asChild variant="outline" className="hover:bg-paper hover:text-ink"><a tabIndex={0} href={cafe.tel}><Phone/>{cafe.phone}</a></Button>
          </div>
        </div>
      </section>
    </main>
    <footer className="flex items-center justify-between px-[5vw] py-6">
      <Brand/>
      <a tabIndex={0} className="flex items-center gap-2 text-sm font-semibold" href="#drinks">Back to top <ArrowUp size={16}/></a>
    </footer>
  </div>
}
