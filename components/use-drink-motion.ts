import type {RefObject} from 'react'
import {useGSAP} from '@gsap/react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {stops} from '@/lib/menu'

gsap.registerPlugin(useGSAP, ScrollTrigger)

type Timeline = gsap.core.Timeline

function brew(tl: Timeline, root: HTMLElement) {
  tl.to('.brew-title', {opacity:0, yPercent:-18, duration:.11}, .075)
    .to('.lineup', {autoAlpha:0, yPercent:-18, duration:.11}, .075)
    .to('.roast', {rotation:-14, duration:.09}, .06)
    .to('.half', {
      xPercent:i=>i?28:-28, rotation:i=>i?29:-29,
      yPercent:-6, duration:.115, ease:'power1.inOut',
    }, .06)
    .to('.roast', {opacity:0, scale:.86, duration:.035}, .165)
    .to('.brew-shadow', {scale:.6, opacity:0, duration:.04}, .16)
    .to('.brew-fill', {y:0, duration:.096}, .104)

  // Each grain falls through the back rim, then disappears behind the front glass.
  root.querySelectorAll<HTMLElement>('.grind i').forEach((grain,i)=>{
    const start = .062 + (i*17%47)*.002
    const topVal = Number(grain.dataset.top ?? 40)
    const end = 66 - topVal
    tl.fromTo(grain, {y:'-6cqw',opacity:i%6===0?1:0}, {y:'0cqw',opacity:1,duration:.009}, start)
      .to(grain, {y:end+'cqw',x:(i%7-3)*.9+'cqw',rotation:i*53,
        duration:.036, ease:'power1.in'}, start+.009)
      .to(grain, {opacity:0,duration:.004}, start+.041)
  })

  // Spout and glass use the same square coordinate system, anchored at the top.
  const latteProduct = root.querySelector('.latte .product')
  if (latteProduct) {
    gsap.set(latteProduct, {transformOrigin:'50% 0%', scale:.55, yPercent:112})
  }
  tl
    .to('.rig', {yPercent:-68, duration:.06, ease:'power1.inOut'}, .18)
    .to('.latte .product', {yPercent:44, duration:.06, ease:'power1.inOut'}, .18)
    .to('.latte .product', {opacity:1, duration:.011}, .226)
    .to('.stream', {scaleY:1, duration:.015}, .221)
    .to('.brew-fill', {y:245, duration:.042}, .219)
    .fromTo('.latte .product img', {maskPosition:'0% 0%'},
      {maskPosition:'0% 100%', duration:.046}, .233)
    .to('.latte .milk', {opacity:0, duration:.01}, .277)
    .to('.stream', {scaleY:0, transformOrigin:'50% 100%',duration:.009}, .252)
    .to('.rig', {yPercent:-78, scale:.55, transformOrigin:'50% 100%',opacity:0, duration:.024}, .258)
    .to('.latte .product', {yPercent:0,scale:1,duration:.045,ease:'power1.inOut'}, .255)
    .set('.latte .product',{transformOrigin:'50% 50%'},.31)
    .to('#sips', {opacity:1, duration:.016}, .284)
    .to('.latte .wash', {opacity:1, duration:.08}, .22)
    .to('.bean', {opacity:1, duration:.03}, .263)
    .fromTo('.bean img',{scale:.25,yPercent:90,rotation:-60},
      {scale:1,yPercent:0,rotation:i=>[-32,53,17,26,61,-19][i],duration:.045},.255)
}

function drinks(tl: Timeline) {
  for (const [name,start,end] of [['latte',.30,.38],['flat',.60,.68],['matcha',.92,1]] as const) {
    const selector = '.'+name
    tl.fromTo(selector+' .word',{yPercent:24,opacity:0},
      {yPercent:0,opacity:1,duration:.054,stagger:.006,ease:'power1.out'}, start-.06)
      .to(selector+' .note',{opacity:1, duration:.018},start-.018)
    if (end===1) continue
    tl.to(selector+' .note',{opacity:0,duration:.014}, end)
      .to(selector+' .word',{yPercent:-24,opacity:0,duration:.059,stagger:.009},end+.014)
    // Separate the two silhouettes along a diagonal before exchanging depth.
    const product = selector+' .product'
    tl.to(product, {xPercent:-21,yPercent:-24,
      rotation:-26,scale:.46,duration:.13,ease:'power1.inOut'},end)
      .to(product, {opacity:0,duration:.034},end+.095)
  }
  tl.to('.latte .wash',{opacity:0,duration:.11},.38)
    .to('.flat .wash',{opacity:1,duration:.11},.49)
    .fromTo('.flat .product',{xPercent:20,yPercent:30,rotation:24,scale:.46},
      {xPercent:0,yPercent:0,rotation:0,scale:1,duration:.136,ease:'power1.inOut'},.464)
    .to('.flat .product',{opacity:1,duration:.03},.465)
    .fromTo('.foam',{clipPath:'ellipse(0% 0% at 48% 36%)'},
      {clipPath:'ellipse(27% 23% at 48% 36%)',duration:.021,repeat:1,repeatDelay:.013,yoyo:true},.612)
    .to('.matcha .wash',{opacity:1,duration:.22},.69)
    .fromTo('.matcha .product',{xPercent:20,yPercent:26,rotation:16,scale:.5},
      {xPercent:0,yPercent:0,rotation:0,scale:1,duration:.15,ease:'power1.inOut'},.77)
    .to('.matcha .product',{opacity:1,duration:.017},.77)
    .to('.matcha .milk',{opacity:0,duration:.015},.895)
    .fromTo('.matcha .product img',{maskPosition:'0% 16%'},
      {maskPosition:'0% 100%',duration:.134},.776)
}

function ingredients(tl:Timeline) {
  const near = (i:number) => i===0 || i===3
  tl.to('.bean img',{
    xPercent:i=>[58,-25,-16,-56,25,-39][i],
    yPercent:i=>[44,-22,12,-64,18,32][i],
    rotation:i=>(i%2?-1:1)*(near(i)?220:90),
    duration:.115, ease:'power1.in',
  },.38)
    .to('.bean img',{
      xPercent:i=>[-14,-32,25,-8,42,-45][i],
      yPercent:i=>[15,-26,14,-28,28,35][i],
      rotation:i=>(i%2?-1:1)*(near(i)?365:150),duration:.105,ease:'power1.out',
    },.495)
    .to('.bean img',{xPercent:i=>i%2?130:-130, yPercent:i=>i<3?-110:110,
      opacity:0,scale:.2,duration:.103},.68)
    .fromTo('.fruit img',{scale:.22,rotation:-86,yPercent:100},
      {scale:1,rotation:i=>[-8,48,24,35,75,-13][i],yPercent:0,duration:.13,
        stagger:.006,ease:'power1.out'},.76)
    .to('.fruit',{opacity:1,duration:.052,stagger:.007},.76)
}

export function useDrinkMotion(
  track:RefObject<HTMLElement|null>, select:(index:number)=>void,
  announce:(name:string)=>void, setReduced:(value:boolean)=>void,
) {
  useGSAP(()=>{
    const root = track.current
    const stage = root?.querySelector<HTMLElement>('.stage')
    if (!root || !stage) return
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: reduce)',()=>{
      setReduced(true)
      select(1)
    })
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      setReduced(false)
      let active = 0
      let settled = 0
      function sync({progress}:ScrollTrigger) {
        const index = stops.reduce((best,stop,i)=>
          Math.abs(stop.at-progress)<Math.abs(stops[best].at-progress)?i:best,0)
        if(index!==active) {
          active=index
          select(index)
        }
        const [from,to]=stops[index].hold
        if(index!==settled && progress>=from-.001 && progress<=to+.001) {
          settled=index
          announce(stops[index].title)
        }
      }
      const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
        trigger:root, start:'top top', end:()=>'+='+Math.max(0, root.offsetHeight-stage.offsetHeight),
        scrub:true, onUpdate:sync, onRefresh:sync,
      }})
      brew(tl,root)
      drinks(tl)
      ingredients(tl)
      stops.forEach(stop=>tl.addLabel(stop.title,stop.at))
      tl.to({}, {duration:1},0)
      let disposed=false
      const images=Array.from(root.querySelectorAll<HTMLImageElement>('img[loading=eager]'))
      const waits: Promise<unknown>[] = images.map(img =>
        typeof img.decode === 'function' ? img.decode() : Promise.resolve()
      )
      if (document.fonts?.ready) waits.unshift(document.fonts.ready)
      Promise.allSettled(waits)
        .then(()=>{if(!disposed) ScrollTrigger.refresh()})
      return ()=>{disposed=true}
    })
    return ()=>media.revert()
  },{scope:track})
}
