import {useEffect, useRef, type RefObject} from 'react'
import {useGSAP} from '@gsap/react'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {stops} from '@/lib/menu'

gsap.registerPlugin(useGSAP, ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

type Timeline = gsap.core.Timeline

function brew(tl: Timeline, root: HTMLElement) {
  tl.to('.brew-title span', {opacity:0, yPercent:-6, duration:.085, ease:'power2.inOut'}, .055)
    .to('.lineup > div', {autoAlpha:0, yPercent:-12, duration:.09, ease:'power2.inOut'}, .065)
    .to('.roast', {rotation:-14, duration:.09, ease:'power2.inOut'}, .06)
    .to('.half', {
      xPercent:i=>i?28:-28, rotation:i=>i?29:-29,
      yPercent:-6, duration:.115, ease:'power2.inOut',
    }, .06)
    .to('.roast', {opacity:0, scale:.86, duration:.035, ease:'power2.in'}, .165)
    .to('.brew-shadow', {scale:.6, opacity:0, duration:.04, ease:'power2.in'}, .16)
    .to('.brew-fill', {y:0, duration:.096, ease:'power2.out'}, .104)

  // Each grain falls through the back rim, then disappears behind the front glass.
  root.querySelectorAll<HTMLElement>('.grind i').forEach((grain,i)=>{
    const start = .062 + (i*17%47)*.002
    const topVal = Number(grain.dataset.top ?? 40)
    const end = 66 - topVal
    tl.fromTo(grain, {y:'-6cqw',opacity:i%6===0?1:0}, {y:'0cqw',opacity:1,duration:.009}, start)
      .to(grain, {y:end+'cqw',x:(i%7-3)*.9+'cqw',rotation:i*53,
        duration:.036, ease:'power2.in'}, start+.009)
      .to(grain, {opacity:0,duration:.004}, start+.041)
  })

  // Spout and glass use the same square coordinate system, anchored at the top.
  const latteProduct = root.querySelector('.latte .product')
  if (latteProduct) {
    gsap.set(latteProduct, {transformOrigin:'50% 0%', scale:.55, yPercent:112})
  }
  tl
    .to('.rig', {yPercent:-68, duration:.06, ease:'power2.inOut'}, .18)
    .to('.latte .product', {yPercent:44, duration:.06, ease:'power2.inOut'}, .18)
    .to('.latte .product', {opacity:1, duration:.012, ease:'power2.out'}, .225)
    .to('.stream', {scaleY:1, duration:.015, ease:'power2.out'}, .221)
    .to('.brew-fill', {y:245, duration:.042, ease:'power2.inOut'}, .219)
    .fromTo('.latte .product img', {maskPosition:'0% 0%'},
      {maskPosition:'0% 100%', duration:.046, ease:'power1.inOut'}, .233)
    .to('.latte .milk', {opacity:0, duration:.012}, .277)
    .to('.stream', {scaleY:0, transformOrigin:'50% 100%',duration:.009, ease:'power2.in'}, .252)
    .to('.rig', {yPercent:-78, scale:.55, transformOrigin:'50% 100%',opacity:0, duration:.026, ease:'power2.in'}, .258)
    .to('.latte .product', {yPercent:0,scale:1,duration:.046,ease:'power3.out'}, .255)
    .set('.latte .product',{transformOrigin:'50% 50%'},.31)
    .to('#sips', {opacity:1, duration:.02, ease:'power2.out'}, .282)
    .to('.latte .wash', {opacity:1, duration:.085, ease:'power2.inOut'}, .22)
    .to('.bean', {opacity:1, duration:.03, ease:'power2.out'}, .263)
    .fromTo('.bean img',{scale:.22,yPercent:90,rotation:-60},
      {scale:1,yPercent:0,rotation:i=>[-32,53,17,26,61,-19][i],duration:.048,ease:'back.out(1.25)'},.255)
}

function drinks(tl: Timeline, root: HTMLElement) {
  // Prepare hand-drawn ink arrow paths for draw-in stroke reveal.
  root.querySelectorAll<SVGPathElement>('.note svg path').forEach((path) => {
    let len = 140
    try {
      len = (typeof path.getTotalLength === 'function' ? path.getTotalLength() : 140) || 140
    } catch {
      len = 140
    }
    gsap.set(path, { strokeDasharray: `${len} ${len + 2}`, strokeDashoffset: len + 2 })
  })

  for (const [name,start,end] of [['latte',.30,.38],['flat',.60,.68],['matcha',.92,1]] as const) {
    const selector = '.'+name
    tl.fromTo(selector+' .word',{yPercent:26,opacity:0,scale:.95},
      {yPercent:0,opacity:1,scale:1,duration:.056,stagger:.007,ease:'power3.out'}, start-.062)
      .to(selector+' .note',{opacity:1, duration:.02, ease:'power2.out'},start-.02)
      .to(selector+' .note svg path',{strokeDashoffset:0, duration:.032, stagger:.006, ease:'power2.out'},start-.02)
    if (end===1) continue
    tl.to(selector+' .note',{opacity:0,duration:.016, ease:'power2.in'}, end)
      .to(selector+' .word',{yPercent:-24,opacity:0,scale:.97,duration:.058,stagger:.008, ease:'power2.in'},end+.012)
    // Separate the two silhouettes along a diagonal before exchanging depth.
    const product = selector+' .product'
    tl.to(product, {xPercent:-22,yPercent:-24,
      rotation:-24,scale:.48,duration:.13,ease:'power2.inOut'},end)
      .to(product, {opacity:0,duration:.036,ease:'power2.in'},end+.092)
  }
  tl.to('.latte .wash',{opacity:0,duration:.11,ease:'power2.inOut'},.38)
    .to('.flat .wash',{opacity:1,duration:.11,ease:'power2.inOut'},.49)
    .fromTo('.flat .product',{xPercent:22,yPercent:30,rotation:22,scale:.48},
      {xPercent:0,yPercent:0,rotation:0,scale:1,duration:.136,ease:'power2.inOut'},.464)
    .to('.flat .product',{opacity:1,duration:.032,ease:'power2.out'},.465)
    .fromTo('.foam',{clipPath:'ellipse(0% 0% at 48% 36%)'},
      {clipPath:'ellipse(27% 23% at 48% 36%)',duration:.023,repeat:1,repeatDelay:.012,yoyo:true,ease:'power2.inOut'},.612)
    .to('.matcha .wash',{opacity:1,duration:.22,ease:'power2.inOut'},.69)
    .fromTo('.matcha .product',{xPercent:22,yPercent:26,rotation:16,scale:.5},
      {xPercent:0,yPercent:0,rotation:0,scale:1,duration:.15,ease:'power2.inOut'},.77)
    .to('.matcha .product',{opacity:1,duration:.02,ease:'power2.out'},.77)
    .to('.matcha .milk',{opacity:0,duration:.016},.895)
    .fromTo('.matcha .product img',{maskPosition:'0% 16%'},
      {maskPosition:'0% 100%',duration:.134,ease:'power1.inOut'},.776)
}

function ingredients(tl:Timeline) {
  const near = (i:number) => i===0 || i===3
  tl.to('.bean img',{
    xPercent:i=>[58,-25,-16,-56,25,-39][i],
    yPercent:i=>[44,-22,12,-64,18,32][i],
    rotation:i=>(i%2?-1:1)*(near(i)?220:90),
    duration:.115, ease:'power2.in',
  },.38)
    .to('.bean img',{
      xPercent:i=>[-14,-32,25,-8,42,-45][i],
      yPercent:i=>[15,-26,14,-28,28,35][i],
      rotation:i=>(i%2?-1:1)*(near(i)?365:150),duration:.105,ease:'power2.out',
    },.495)
    .to('.bean img',{xPercent:i=>i%2?130:-130, yPercent:i=>i<3?-110:110,
      opacity:0,scale:.2,duration:.103,ease:'power2.in'},.68)
    .fromTo('.fruit img',{scale:.2,rotation:-86,yPercent:100},
      {scale:1,rotation:i=>[-8,48,24,35,75,-13][i],yPercent:0,duration:.13,
        stagger:.007,ease:'back.out(1.2)'},.76)
    .to('.fruit',{opacity:1,duration:.052,stagger:.007,ease:'power2.out'},.76)
}

export function useDrinkMotion(
  track:RefObject<HTMLElement|null>, select:(index:number)=>void,
  announce:(name:string)=>void, setReduced:(value:boolean)=>void,
  ready = true,
) {
  const readyRef = useRef(ready)
  const syncOnReadyRef = useRef<(() => void) | null>(null)
  const killEntranceRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    readyRef.current = ready
    if (ready) syncOnReadyRef.current?.()
  }, [ready])

  useGSAP(()=>{
    const root = track.current
    const stage = root?.querySelector<HTMLElement>('.stage')
    if (!root || !stage) return
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: reduce)',()=>{
      setReduced(true)
      select(1)
      announce(stops[1].title)
    })
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      setReduced(false)
      let active = -1
      let settled = -1
      function syncProgress(progress: number) {
        const index = stops.reduce((best,stop,i)=>
          Math.abs(stop.at-progress)<Math.abs(stops[best].at-progress)?i:best,0)
        if(index!==active) {
          active=index
          select(index)
        }
        const [from,to]=stops[index].hold
        if(readyRef.current && index!==settled && progress>=from-.008 && progress<=to+.008) {
          settled=index
          announce(stops[index].title)
        }
      }
      const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
        trigger:root, start:'top top', end:()=>'+='+Math.max(0, root.offsetHeight-stage.offsetHeight),
        scrub:.22,
        onUpdate: (self) => { if (self.progress > 0.005) killEntranceRef.current?.() },
        onRefresh: () => syncProgress(tl.progress()),
      }})
      tl.eventCallback('onUpdate', () => syncProgress(tl.progress()))
      syncOnReadyRef.current = () => syncProgress(tl.progress())
      brew(tl,root)
      drinks(tl,root)
      ingredients(tl)
      stops.forEach(stop=>tl.addLabel(stop.title,stop.at))
      tl.to({}, {duration:1},0)
      syncProgress(tl.progress())
      // Keep the same normalized scroll position when rotation changes the sticky distance.
      // Ignore tiny mobile URL-bar height shifts; leave direct links to menu/quiz alone.
      let lastWidth = window.innerWidth
      let distance = root.offsetHeight - stage.offsetHeight
      const onResize = () => {
        const nextWidth = window.innerWidth
        const prevDistance = distance
        const next = root.offsetHeight - stage.offsetHeight
        const widthChanged = nextWidth !== lastWidth
        lastWidth = nextWidth
        if (next === prevDistance || (!widthChanged && Math.abs(next - prevDistance) < 40)) return
        const progress = prevDistance > 0 ? -root.getBoundingClientRect().top / prevDistance : 0
        const top = window.scrollY + root.getBoundingClientRect().top
        distance = next
        if (next > 0 && progress > 0 && progress <= 1) {
          window.scrollTo({top: top + next * progress, behavior: 'instant'})
          ScrollTrigger.refresh()
        }
      }
      // Both heights use svh. A global refresh after image decode can cancel
      // native smooth scrolling if the visitor has already chosen a drink.
      window.addEventListener('resize', onResize)
      return ()=>{
        syncOnReadyRef.current = null
        window.removeEventListener('resize', onResize)
      }
    })
    return ()=>media.revert()
  },{scope:track})

  useGSAP(()=>{
    if (!ready) return
    const root = track.current
    if (!root) return
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)',()=>{
      let entranceTweens: gsap.core.Tween[] = []
      const killEntrance = () => {
        if (entranceTweens.length === 0) return
        entranceTweens.forEach(tw => tw.progress(1).kill())
        entranceTweens = []
      }
      killEntranceRef.current = killEntrance
      // Gentle hero settle-in once loading curtain clears (killed immediately if user scrolls)
      if (window.scrollY < 40) {
        entranceTweens = [
          gsap.from('.brew-title span', { y: 18, duration: 0.72, ease: 'power3.out', overwrite: 'auto' }),
          gsap.from('.brew-art', { y: 20, scale: 0.96, duration: 0.85, delay: 0.06, ease: 'power3.out', clearProps: 'transform' }),
          gsap.from('.lineup button', { x: 18, duration: 0.58, stagger: 0.07, delay: 0.12, ease: 'power3.out', clearProps: 'transform' }),
        ]
      }
      return ()=>{
        killEntrance()
        killEntranceRef.current = null
      }
    })
    return ()=>media.revert()
  },{dependencies:[ready],scope:track})
}
