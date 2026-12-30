'use client'

import Image from 'next/image'
import {memo, useEffect, useRef, useState} from 'react'
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, MapPin} from 'lucide-react'
import {Button} from '@/components/ui/button'
import {drinks, stops} from '@/lib/menu'
import {BrewArtwork} from './brew-artwork'
import {useDrinkMotion} from './use-drink-motion'

function InkArrow() {
  return <svg viewBox="0 0 100 60" fill="none" aria-hidden="true">
    <path d="M3 8Q61 -6 94 53M76 46Q85 49 95 54L96 36"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

export const Drinks = memo(function Drinks({ready = true}: {ready?: boolean}) {
  const track = useRef<HTMLElement>(null)
  const pendingRef = useRef<{index: number; until: number} | null>(null)
  const [current, setCurrent] = useState(0)
  const [announcement, announce] = useState('')
  const [reduced, setReduced] = useState(false)
  useDrinkMotion(track, setCurrent, announce, setReduced, ready)
  const first = reduced ? 1 : 0
  const last = stops.length-1

  useEffect(() => {
    const clearPending = () => { pendingRef.current = null }
    window.addEventListener('wheel', clearPending, {passive: true})
    window.addEventListener('touchstart', clearPending, {passive: true})
    return () => {
      window.removeEventListener('wheel', clearPending)
      window.removeEventListener('touchstart', clearPending)
    }
  }, [])

  function activeIndex() {
    const pending = pendingRef.current
    if (pending && Date.now() < pending.until) return pending.index
    pendingRef.current = null
    return current
  }

  function choose(index:number) {
    if (index<first || index>last) return
    if (reduced) {
      pendingRef.current = null
      setCurrent(index)
      announce(stops[index].title)
      return
    }
    const root = track.current
    const stage = root?.querySelector<HTMLElement>('.stage')
    if (!root || !stage) return
    pendingRef.current = {index, until: Date.now() + 900}
    const top = window.scrollY + root.getBoundingClientRect().top
    const distance = Math.max(0, root.offsetHeight - stage.offsetHeight)
    window.scrollTo({top:top + distance * stops[index].at, behavior:'smooth'})
  }

  return <section id="drinks" aria-label="Bikaner in three sips" ref={track} className="track">
    <div className="stage" data-scene={current}>
      <div className="intro">
        <h1 className="brew-title"><span className="block">Bikaner <em>in three</em> sips.</span></h1>
        <BrewArtwork/>
        <div className="lineup" role="group" aria-label="Jump to a drink" inert={current!==0}>
          <div>{drinks.map((drink,i)=><button key={drink.id} onClick={()=>choose(i+1)}>
            <Image src={'/images/'+drink.id+'.webp'} width={760} height={760}
              alt="" loading="eager" decoding="async" draggable={false}/>
            {drink.title} <ArrowUpRight aria-hidden size={19}/>
          </button>)}</div>
        </div>
      </div>
      <div id="sips" aria-hidden="true">Bikaner in Three Sips</div>
      {drinks.map((drink,i)=><div key={drink.id} className={'drink '+drink.id} aria-hidden={current!==i+1}>
        <div className="wash" style={{backgroundColor:drink.color}}/>
        <h2 className="sr-only">{drink.title}</h2>
        <div className="display" aria-hidden="true">
          {drink.lines.map(line=><span className="word" key={line}>{line}</span>)}
        </div>
        <div className="composition">
          <div className="product">
            {drink.id!=='flat' && <div className="milk" aria-hidden="true"/>}
            <Image src={'/images/'+drink.id+'.webp'} alt={drink.alt} width={760} height={760}
              loading={i===0?'eager':'lazy'} fetchPriority={i===0?'high':undefined} decoding="async" draggable={false}/>
            {drink.id==='flat' && <div className="foam" aria-hidden="true"/>}
          </div>
          <div className="note note-a">{drink.notes[0]}<InkArrow/></div>
          <div className="note note-b">{drink.notes[1]}<InkArrow/></div>
        </div>
      </div>)}
      <div className="ingredients" aria-hidden="true">
        {Array.from({length:6},(_,i)=>
          <span key={i} className={'bean b'+i}>
            <Image src="/images/bean.webp" alt="" width={340} height={340} draggable={false}/>
          </span>
        )}
        {['mango','leaf','leaf','mango','mango','leaf'].map((kind,i)=>
          <span className={'fruit b'+i} key={i}>
            <Image src={'/images/'+kind+'.svg'} width={140} height={140} alt="" draggable={false}/>
          </span>
        )}
      </div>
      <div className="tray">
        <a className="location" href="#visit"><MapPin size={18} aria-hidden/> JNV Colony, Bikaner</a>
        <button className="scroll-cue" onClick={()=>{
          const base = activeIndex()
          if (base===last) {
            pendingRef.current = null
            const menu = document.getElementById('menu')
            menu?.focus({preventScroll:true})
            menu?.scrollIntoView({behavior: reduced ? 'auto' : 'smooth'})
          } else {
            choose(base+1)
          }
        }}>
          <ArrowDown size={18} aria-hidden/>
          {current===0 ? <>
            <span className="label-long">Scroll to brew</span>
            <span className="label-short">Brew</span>
          </> : current===last ? 'View menu' : 'Next sip'}
        </button>
        <a className="scroll-cue menu-cue" href="#menu"><ArrowDown size={18} aria-hidden/>View menu</a>
        <div className="pager" role="group" aria-label="Choose a scene"
          onKeyDown={event=>{
            if (event.key==='ArrowLeft' || event.key==='ArrowRight') {
              event.preventDefault()
              choose(activeIndex()+(event.key==='ArrowLeft'?-1:1))
            }
          }}>
          <Button size="icon" variant="outline" aria-label="Previous scene" aria-disabled={current===first} onClick={()=>choose(activeIndex()-1)}><ArrowLeft aria-hidden/></Button>
          <div className="stops">
            {stops.map(({title},i)=><button key={title} aria-label={title} title={title}
              aria-current={current===i?'step':undefined} onClick={()=>choose(i)}/>)}
          </div>
          <Button size="icon" aria-label="Next scene" aria-disabled={current===last} onClick={()=>choose(activeIndex()+1)}><ArrowRight aria-hidden/></Button>
        </div>
        <span className="sr-only" role="status" aria-atomic="true">{announcement}</span>
      </div>
    </div>
  </section>
})
