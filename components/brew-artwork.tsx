import Image from 'next/image'

// Both cutouts use the same photograph and the same contour in bean coordinates.
const seam = '49% -15%, 50% 0, 49% 12%, 52% 24%, 48% 37%, 48% 49%, 52% 62%, 51% 73%, 53% 87%, 51% 100%, 51% 115%'
const grounds = Array.from({length:48}, (_,i) => {
  const topVal = i%6===0 ? 52 + i%13 : 37 + (i*11%17)
  return {
    topVal,
    style: {
      left: (50 + Math.sin(i*27.4)*(2+i%8)).toFixed(2) + '%',
      top: topVal + '%',
      width: (.48 + (i*19%13)*.14).toFixed(2) + '%',
      rotate: i*137+'deg',
    },
  }
})

export function BrewArtwork(){
  return <div className="composition brew-art" aria-hidden="true">
    <div className="rig">
    <div className="brew-shadow"/>
    <div className="roast">
      {['0','100%'].map((edge,i)=>
        <div className="half" key={edge}>
          <div style={{clipPath:'polygon('+edge+' -15%,'+seam+','+edge+' 115%)'}}>
            <Image src="/images/bean.webp" width={340} height={340} alt=""
              loading="eager" fetchPriority={i===0?'high':'auto'} draggable={false}/>
          </div>
        </div>
      )}
    </div>
    <div className="grind">
      {grounds.map((g,i)=><i key={i} data-top={g.topVal} style={g.style}/>)}
    </div>
    <div className="brewer">
      <div className="stream"/>
      <svg viewBox="0 0 600 400" fill="none">
        <defs>
          <linearGradient id="glass">
            <stop stopColor="#433327" stopOpacity=".7"/>
            <stop offset=".035" stopColor="#fff" stopOpacity=".85"/>
            <stop offset=".08" stopColor="#ac997e" stopOpacity=".36"/>
            <stop offset=".18" stopColor="white" stopOpacity=".7"/>
            <stop offset=".35" stopColor="#fff" stopOpacity=".12"/>
            <stop offset=".65" stopColor="#d4c8ad" stopOpacity=".19"/>
            <stop offset=".86" stopColor="#634c36" stopOpacity=".36"/>
            <stop offset=".94" stopColor="#fff" stopOpacity=".8"/>
            <stop offset="1" stopColor="#554536" stopOpacity=".68"/>
          </linearGradient>
          <linearGradient id="brass">
            <stop stopColor="#3b2414"/><stop offset=".025" stopColor="#ac7544"/>
            <stop offset=".065" stopColor="#fff2c6"/><stop offset=".09" stopColor="#ad784b"/>
            <stop offset=".14" stopColor="#714229"/><stop offset=".23" stopColor="#d9a86b"/>
            <stop offset=".29" stopColor="#fff5d7"/><stop offset=".42" stopColor="#d5a066"/>
            <stop offset=".55" stopColor="#a76736"/><stop offset=".71" stopColor="#532d16"/>
            <stop offset=".81" stopColor="#341b0f"/><stop offset=".93" stopColor="#bf8c57"/>
            <stop offset=".98" stopColor="#f2cca0"/><stop offset="1" stopColor="#724c31"/>
          </linearGradient>
          <linearGradient id="coffee" x2=".3" y2="1">
            <stop stopColor="#d68b3b"/><stop offset=".3" stopColor="#894017"/>
            <stop offset="1" stopColor="#2d1308"/>
          </linearGradient>
          <clipPath id="cone"><path d="M90 54L271 335H329L510 54Z"/></clipPath>
        </defs>
        <path d="M466 139C617 49 624 213 446 244Q402 255 383 233" stroke="#422c1f" strokeWidth="29"/>
        <path d="M466 139C617 49 624 213 446 244Q402 255 383 233" stroke="url(#brass)" strokeWidth="24"/>
        <path d="M478 132C607 62 614 203 438 239" stroke="#fff2ca" strokeWidth="4" opacity=".8"/>
        <ellipse cx="300" cy="54" rx="220" ry="42" stroke="#5c4a38" strokeWidth="3" fill="url(#glass)"/>
        <ellipse cx="300" cy="54" rx="212" ry="37" stroke="white" strokeWidth="6"/>
        <path d="M80 55L262 339Q300 353 338 339L520 55" fill="url(#glass)" stroke="#675947" strokeWidth="3"/>
        <g clipPath="url(#cone)">
          <g className="brew-fill">
            <path d="M110 122H490V352H110Z" fill="url(#coffee)"/>
            <ellipse cx="300" cy="122" rx="167" ry="26" fill="#cb7e37"/>
            <ellipse cx="300" cy="124" rx="155" ry="22" fill="#56240d"/>
          </g>
          {Array.from({length:17},(_,i)=>{
            const x = 300 + 218*Math.sin((i-8)*.19)
            const y = 56 + 42*Math.cos((i-8)*.19)
            const d = 'M'+x+' '+y+' Q'+(x*.73+105)+' 240 '+(300+(x-300)*.12)+' 340'
            return <g key={i}>
              <path d={d} stroke="#483526" strokeWidth="9" opacity=".24"/>
              <path d={d} transform="translate(-4 0)" stroke="white" strokeWidth="5" opacity=".78"/>
            </g>
          })}
        </g>
        <path d="M80 54C80 111 520 111 520 54" stroke="#604c38" strokeWidth="7"/>
        <path d="M80 51C80 108 520 108 520 51" stroke="white" strokeWidth="5"/>
        <path d="M126 123C147 174 453 174 474 123L441 176C392 218 209 218 159 176Z" fill="url(#brass)" stroke="#523521" strokeWidth="2"/>
        <path d="M133 131C168 175 432 175 467 131" stroke="#ffe5aa" strokeWidth="3"/>
        <path d="M163 174Q300 229 437 174" stroke="#f4dcbc" strokeWidth="2"/>
        <path d="M250 317H350L326 367V389Q300 403 274 389V367Z" fill="url(#brass)" stroke="#543821" strokeWidth="3"/>
        <ellipse cx="300" cy="326" rx="125" ry="22" fill="url(#glass)" stroke="#856546" strokeWidth="4"/>
        <ellipse cx="300" cy="322" rx="125" ry="22" stroke="white" strokeWidth="4"/>
        <path d="M175 324V335C178 366 422 366 425 335V324C422 353 178 353 175 324Z" fill="url(#brass)"/>
        <path d="M275 373Q300 383 325 373" stroke="#ffedc1" strokeWidth="3"/>
        <ellipse cx="300" cy="391" rx="23" ry="4" fill="#442819"/>
      </svg>
    </div>
    </div>
  </div>
}
