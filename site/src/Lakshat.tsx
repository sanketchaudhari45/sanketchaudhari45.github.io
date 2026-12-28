import { useEffect, useState } from 'react'
import { Host, Scene } from './Guide'

/** The words come from the real app's English and Marathi files. */
const T = {
  en: { important: 'Important reminder', title: 'Start the water motor', who: 'For Baba, set by Aai', done: 'Done!', ten: 'In 10 min', hi: 'Good morning, Baba', hiA: 'Good morning, Aai', none: '0 of 2 done today', all: '1 of 2 done today', late: '6:30 am, not done yet', got: 'Delivered to phone', home: 'Our home', me: 'Only me', off: 'No internet', later: 'Later today', gas: 'Pay the gas bill', today: 'Today', lists: 'Lists', spend: 'Spending', am: 'am' },
  mr: { important: 'महत्वाचा reminder', title: 'पाण्याची motor चालू करा', who: 'बाबांसाठी, आईने लावलं', done: 'झालं!', ten: '10 min नंतर', hi: 'शुभ सकाळ, बाबा', hiA: 'शुभ सकाळ, आई', none: 'आज 2 पैकी 0 झाले', all: 'आज 2 पैकी 1 झाले', late: '6:30, अजून झालं नाही', got: 'Phone वर पोचलं', home: 'आपलं घर', me: 'फक्त मी', off: 'Internet नाही', later: 'आज नंतर', gas: 'Gas bill भरा', today: 'आज', lists: 'यादी', spend: 'खर्च', am: 'am' },
}
const Tick = () => <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>

export function Lakshat() {
  const [online, setOnline] = useState(true), [mr, setMr] = useState(false)
  const [baba, setBaba] = useState<'ring' | 'later' | 'done'>('ring'), [aai, setAai] = useState(false), [fly, setFly] = useState(false)
  const t = T[mr ? 'mr' : 'en']

  useEffect(() => { // the update travels only while there is internet
    if (baba !== 'done' || aai || !online) return
    setFly(true)
    const id = setTimeout(() => { setAai(true); setFly(false) }, 900)
    return () => { clearTimeout(id); setFly(false) }
  }, [baba, aai, online])
  useEffect(() => { if (baba === 'later') { const id = setTimeout(() => setBaba('ring'), 2600); return () => clearTimeout(id) } }, [baba])

  const say = aai ? 'Aai can see it is done. Nobody had to call and ask.'
    : baba === 'done' && !online ? 'No internet, so the tick is saved on Baba\'s phone. Go back online and watch it reach Aai.'
    : baba === 'later' ? 'It will ring again in 10 minutes. I sped that up for you.'
    : !online ? 'The alarm still rings without internet. Press Done on Baba\'s phone.' : undefined

  const App = ({ mine }: { mine: boolean }) => {
    const ok = mine ? baba === 'done' : aai
    return (
      <div className="lk-app" lang={mr ? 'mr' : 'en'}>
        <div className="lk-head"><b>{mine ? t.hi : t.hiA}</b><span>{ok ? t.all : t.none}</span></div>
        {mine && !online && <p className="lk-off">{t.off}</p>}
        <div className="lk-tabs"><span>{t.home}</span><span>{t.me}</span></div>
        <div className={`lk-row ${ok ? 'ok' : 'late'}`}>
          <i>{ok && <Tick />}</i><div><b>{t.title}</b><span>{ok ? t.done : t.late}</span>{!mine && !ok && <span className="lk-got">{t.got}</span>}</div>
        </div>
        <h4>{t.later}</h4>
        <div className="lk-row"><i /><div><b>{t.gas}</b><span>1:00 pm</span></div></div>
        <div className="lk-nav"><b>{t.today}</b><span>Calendar</span><span>{t.lists}</span><span>{t.spend}</span><span>Family</span></div>
      </div>
    )
  }

  return (
    <Scene id="lakshat" name="Lakshat" className="lakshat" back={<img src="/art/bg-lakshat.webp" alt="" loading="lazy" />}>
      <div className="lead">
        <h2>Lakshat never lets home forget</h2>
        <p className="kind">Family reminder app for Android and web. It works today, and I keep improving it.</p>
        <Host pose="lakshat" now={say} lines={[
          'This is Lakshat, my app for families. "Lakshat" is Marathi for "remembered". Press Done on Baba\'s phone and watch Aai\'s.',
          'I built it with Flutter, Supabase and Firebase. It has reminders, shopping, notes, spending and a shared calendar.',
          'Important alarms ring even when the phone is locked. The whole app speaks Marathi and English.',
        ]}>
          <div className="acts">
            <button className="btn small teal" aria-pressed={!online} onClick={() => setOnline(!online)}>{online ? 'Go offline' : 'Go online'}</button>
            <button className="btn small plain" lang={mr ? 'en' : 'mr'} onClick={() => setMr(!mr)}>{mr ? 'English' : 'मराठी'}</button>
            {(aai || baba === 'done') && <button className="btn small plain" onClick={() => { setBaba('ring'); setAai(false) }}>Start again</button>}
          </div>
        </Host>
        <p className="links"><span>Demo of the real app's screens and words</span></p>
      </div>
      <div className="demo phones">
        <figure className="phone">
          <div className="screen">
            {baba === 'ring' ? (
              <div className="lk-alarm" lang={mr ? 'mr' : 'en'}>
                {!online && <p className="lk-off">{t.off}</p>}
                <span>{t.important}</span><strong>6:30<small>{t.am}</small></strong>
                <img src="/art/lk-bird.webp" alt="" width="320" height="320" loading="lazy" />
                <b>{t.title}</b><span>{t.who}</span>
                <button className="lk-done" onClick={() => setBaba('done')}><Tick /> {t.done}</button>
                <button className="lk-ten" onClick={() => setBaba('later')}>{t.ten}</button>
              </div>
            ) : App({ mine: true })}
          </div>
          <figcaption>Baba's phone</figcaption>
        </figure>
        <span className={`wire ${online ? '' : 'cut'} ${fly ? 'fly' : ''}`} aria-hidden="true"><i /></span>
        <figure className="phone"><div className="screen">{App({ mine: false })}</div><figcaption>Aai's phone</figcaption></figure>
      </div>
    </Scene>
  )
}
