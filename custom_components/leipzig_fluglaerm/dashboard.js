// Home Assistant custom panel and Lovelace card. All times are Leipzig local time.
const zone = 'Europe/Berlin';
const dayKey = (offset = 0, now = new Date()) => {
  const local = now.toLocaleDateString('sv-SE', {timeZone: zone});
  const day = new Date(local + 'T12:00Z');
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
};
const hour = (now = new Date()) => Number(now.toLocaleString('de-DE', {timeZone: zone, hour:'2-digit', hourCycle:'h23'}).slice(0, 2));
const short = key => key.slice(8) + '.' + key.slice(5, 7) + '.';
const num = n => Number.isFinite(n) ? n.toLocaleString('de-DE') : '–';
const db = n => Number.isFinite(n) ? num(n) + ' dB(A)' : '–';
const h = event => Number(event[0].slice(0,2));
function range(days, key, start, end) {
  const events = days[key]?.events;
  return Array.isArray(events) ? events.filter(e => h(e) >= start && h(e) < end) : null;
}
function night(days, now) {
  const offset = hour(now) < 6 ? -1 : 0;
  const from = dayKey(offset-1, now), to = dayKey(offset, now);
  const a = range(days, from, 22, 24), b = range(days, to, 0, 6);
  return {from, to, events:a && b ? [...a,...b] : null};
}
const maxLevel = events => events?.length ? Math.max(...events.map(e => e[1]).filter(Number.isFinite)) : null;
const styles = `
:host{display:block;--fg:#f2f2f3;--sub:#c0c3c6;--dim:#a1a5a9;--line:#ffffff19;--accent:#56ddc7;color:var(--fg);font:14px/1.45 var(--ha-font-family-body,system-ui,sans-serif);font-variant-numeric:tabular-nums;container-type:inline-size}
*{box-sizing:border-box} .panel{height:100%;overflow:auto;background:#141415}
header,.row,.legend{display:flex;align-items:center;gap:12px}
header{height:56px;padding:0 12px;font-size:18px;background:#19191b;position:sticky;top:0;z-index:2}
main{max-width:1200px;margin:auto;background:#141415;padding:24px}
.row{justify-content:space-between;flex-wrap:wrap}
h1,h2,h3,p{margin:0}h1{font-size:28px;letter-spacing:-.5px}h2{font-size:18px}h3{font-size:16px}
h1,h2,h3,b,th{font-weight:500}small,p,.legend{color:var(--dim);font-size:13px}
button,a{color:inherit}button,summary{font:inherit;cursor:pointer}
button{border:1px solid transparent;background:transparent;border-radius:8px;padding:8px 12px;transition:background .12s ease-out}
button:hover,button[aria-pressed=true]{background:#29292c;border-color:var(--line)}
:is(button,summary,a):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
section,details{margin-top:16px;background:#19191b;border:1px solid var(--line);border-radius:12px;padding:20px;min-width:0}
.dot{display:inline-block;background:var(--c);height:8px;width:8px;border-radius:50%;margin-right:8px}
.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:right;white-space:nowrap;padding:8px 12px;border-bottom:1px solid var(--line)}
td:first-child,th:first-child{text-align:left;color:var(--sub);position:sticky;left:0;background:#19191b;padding-left:0}
td:last-child,th:last-child{padding-right:0}tr:last-child td{border:0}
td small{margin-left:8px}.main td:not(:first-child){font-size:24px;line-height:1.2}
summary{font-weight:500}details p{margin:12px 0;color:var(--sub)}a{color:var(--accent);text-decoration:underline;text-underline-offset:4px}
.pick{border-color:var(--line);height:40px}.pick ha-icon,header ha-icon{--mdc-icon-size:16px;margin-right:8px}
.controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
.controls button{font-size:13px;color:var(--sub)}.controls button[aria-pressed=true]{color:var(--fg)}
.legend{flex-wrap:wrap;gap:16px;margin:12px 0}
.days{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));min-width:var(--w);gap:4px}
.day{padding:8px 0;min-width:0}.bars{height:148px;display:flex;align-items:end;justify-content:center;gap:4px;border-bottom:1px solid #525255;background:repeating-linear-gradient(0deg,#ffffff10 0 1px,transparent 1px 36px)}
.bar{width:var(--bw);max-width:24px;background:var(--c);position:relative;border-radius:4px 4px 0 0}
.bar span{font-size:12px;color:var(--c);position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%)}
.day small{display:block;margin-top:8px}.day[aria-pressed=true] small{color:var(--accent)}
.profile{margin-top:28px}.band{display:grid;grid-template-columns:repeat(24,minmax(0,1fr));height:148px;align-items:end;position:relative}
.slot{height:100%;position:relative;text-align:center;border-left:1px solid var(--line)}
.dark{background:#ffffff09}.stick{position:absolute;bottom:0;left:50%;width:2px;background:var(--c)}
.stick:after{content:'';position:absolute;top:-4px;left:-3px;border-radius:50%;width:8px;height:8px;background:var(--c)}
.stick b{position:absolute;bottom:calc(100% + 4px);left:0;transform:translateX(-50%);font-size:12px}
.axis{display:grid;grid-template-columns:repeat(24,minmax(0,1fr));text-align:center;font-size:12px;color:var(--dim);padding:4px 0;border-top:1px solid var(--line)}
.plot{display:grid;grid-template-columns:32px 1fr;margin:16px 0 8px;min-width:456px}
.y{height:148px;display:flex;flex-direction:column;justify-content:space-between;font-size:12px;color:var(--dim)}
.rule{position:absolute;left:0;right:0;border-bottom:1px solid var(--line)}
.event{border-bottom:1px solid var(--line);padding:8px 0}.events{max-height:208px;overflow:auto}
.sep{border-top:1px solid var(--line);margin-top:12px;padding-top:12px}
footer{padding-top:16px;color:var(--dim);font-size:13px}
@container(max-width:680px){main{padding:16px}section,details{padding:16px}h1{font-size:24px}th,td{padding:8px}td small{margin:0;display:block}.row{gap:8px}.legend{gap:12px}}
@container(max-width:480px){main{padding:8px}section,details{padding:12px}th,td{font-size:12px;padding:8px 4px}.dot{margin-right:4px}.main td:not(:first-child){font-size:20px}.pick{padding:8px}.legend,small,p{font-size:12px}.days{gap:0}.day small,.bar span{font-size:11px}.bars{gap:4px}.controls{gap:4px}.controls button{padding:8px}.plot{min-width:0;grid-template-columns:24px 1fr}.axis span:nth-child(even),.stick b{visibility:hidden}.band,.y{height:120px}.stick:after{width:6px;height:6px;left:-2px}}
@media(prefers-reduced-motion:reduce){button{transition:none}}
`;
const stations = [['055','Lindenthal'],['053','Gundorf'],['044','Böhlitz-Ehrenberg'],['031','Stahmeln 1'],['045','Stahmeln 2'],['025','Bad Lauchstädt 1']];
const colors=['var(--accent)','#c1c6d0','#efb278','#9cbaf4','#dfa4bc','#c4d28d'];
const dot = (name,color) => `<span><i class="dot" style="--c:${color}"></i>${name}</span>`;
const time = v => /^\d\d:\d\d:\d\d$/.test(v) ? v : '–';
const row = (label,values,cls='')=>`<tr class="${cls}"><td>${label}</td>${values.map(v=>'<td>'+v+'</td>').join('')}</tr>`;
function compare(data,now) {
  const key=dayKey(0,now), today=data.map(s=>s.days[key]), nights=data.map(s=>night(s.days,now));
  const rows=[
    row('Heute <small>ab 00 Uhr</small>',today.map(d=>num(d?.count)),'main'),
    row('Letzte Nacht <small>22–06 Uhr</small>',nights.map(n=>num(n.events?.length)),'main'),
    row('Tagsüber <small>06–22 Uhr</small>',data.map(s=>hour(now)>=6?num(range(s.days,key,6,22)?.length):'–')),
    row('Nachtspitze',nights.map(n=>db(maxLevel(n.events)))),
    row('Spitze heute',today.map(d=>db(d?.peak))),
    row('Zuletzt heute',today.map(d=>time(d?.last_time))),
    row('Fluglärm Lden',today.map(d=>db(d?.aircraft_lden))),
    row('Gesamt Leq3',today.map(d=>db(d?.ambient_leq)))
  ];
  return `<section><div class="scroll"><table><thead><tr><th>Überflüge</th>${data.map(s=>'<th>'+dot(s.name,s.color)+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>
  <p>Letzte Nacht vom ${short(nights[0].from)} bis ${short(nights[0].to)}</p></section>`;
}
function hoursOf(record,limits) {
  return Array.from({length:24},(_,i)=>{
    const events=record?.events?.filter(e=>h(e)===i);
    const peak=maxLevel(events), limit=limits[i>=6&&i<22?0:1];
    return {i,events,peak,limit,flag:Number.isFinite(peak)&&peak>limit};
  });
}
function source(code,key) {
  return 'https://www.dfld.de/Mess/StatTag.php?L=G&E=D&D='+short(key)+key.slice(0,4)+'&R=009&StatNr='+code;
}
function draft(s,key,slot) {
  const date=short(key)+key.slice(0,4);
  const title='Bitte um Prüfung von Fluglärm · '+s.name+' · '+date+' · '+slot.i+' Uhr';
  const lines=[
    'Sehr geehrte Damen und Herren,','',
    'bitte prüfen Sie die folgenden vom DFLD erkannten möglichen Überflüge im Umfeld des Flughafens Leipzig/Halle.',
    '', 'Messpunkt '+s.name+' (DFLD 009/'+s.code+')',date+' · Ortszeit Leipzig',
    'Ereigniszeiten '+slot.events.map(e=>time(e[0])).join(', '),
    'Höchster Pegel dieser Stunde '+db(slot.peak),
    'Quelle '+source(s.code,key),'',
    'Der Stundenhöchstwert ist bei mehreren Ereignissen keinem einzelnen Flug zugeordnet. Die automatische Erkennung ist orientierend.',
    'Eigener Beobachtungsort und Wahrnehmung [bitte ergänzen]','',
    'Können Sie die Flugbewegungen zuordnen und prüfen, ob die geltenden Vorgaben eingehalten wurden? Vielen Dank für Ihre Rückmeldung.','',
    'Mit freundlichen Grüßen','[Name und Kontakt]'
  ];
  return 'mailto:flsb@smil.sachsen.de?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(lines.join('\r\n'));
}
function profile(s,key,now) {
  const d=s.days[key],slots=hoursOf(d,s.limits);
  const max=Math.max(80,Math.ceil((Math.max(0,...slots.map(a=>a.peak||0))+8)/10)*10);
  const min=Math.min(40,Math.floor(Math.min(50,...slots.filter(a=>Number.isFinite(a.peak)).map(a=>a.peak))/10)*10-10);
  const plot=slots.map(({i,events,peak,flag})=>{
    const level=Number.isFinite(peak);
    const title=i+' Uhr · '+(level?db(peak):events&&!(key===dayKey(0,now)&&i>hour(now))?'Kein erkannter Überflug':'Keine Daten');
    return `<div class="slot ${i<6||i>=22?'dark':''}" title="${title}" aria-label="${title}">${level?`<div class="stick" style="height:${100*(peak-min)/(max-min)}%;--c:${flag?'#f5ba70':s.color}"><b>${num(peak)}</b></div>`:''}</div>`;
  }).join('');
  const list=slots.filter(x=>x.events?.length).reverse().map(slot=>{
    const {events,peak,limit,flag,i}=slot;
    return `<div class="event"><div class="row"><b>${i.toString().padStart(2,'0')} Uhr · ${events.length}×</b><span>${db(peak)}</span></div>
      <p>${events.map(e=>time(e[0])).join(' · ')}</p>
      <div class="row"><small>${flag?'<span style="color:#f5ba70">Über Prüfwert '+db(limit)+'</span>':'Stundenmaximum'}</small>
      <a href="${draft(s,key,slot)}">E-Mail entwerfen</a></div></div>`;
  }).join('');
  return `<section><div class="row"><h3>${dot(s.name,s.color)}</h3><a href="${source(s.code,key)}" target="_blank" rel="noopener noreferrer">DFLD-Messwerte</a></div>
    <div class="legend"><span>${num(d?.count)} Überflüge</span><span>Spitze ${db(d?.peak)}</span><span>Lden ${db(d?.aircraft_lden)}</span><span>Gesamt ${db(d?.ambient_leq)}</span></div>
    <div class="scroll"><div class="plot">
      <div class="y"><span>${max}</span><span>${(max+min)/2}</span><span>${min}</span></div>
      <div><div class="band"><div class="rule" style="top:50%"></div>${plot}</div>
      <div class="axis">${slots.map(({i})=>'<span>'+String(i).padStart(2,'0')+'</span>').join('')}</div></div>
    </div></div>
    <p>Stundenmaxima in dB(A) · Nacht grau hinterlegt</p>
    <div class="events sep">${list||'<p>'+(d?.events?'Keine Überflüge erkannt':'Keine Ereignisdaten')+'</p>'}</div></section>`;
}
const law=`<details id="law"><summary>Welche Werte gelten für Leipzig/Halle?</summary>
  <p>Ein Spitzenpegel allein belegt keinen Verstoß. Die gesetzlichen Werte grenzen Schutzzonen für bestehende zivile Flughäfen ab. Grundlage sind berechnete Fluggeräusche in den sechs verkehrsreichsten Monaten des Prognosejahres.</p>
  <table><tbody>
  <tr><td>Tag · 06–22 Uhr</td><td>Zone 1 über 65 dB(A)<br>Zone 2 über 60 dB(A)</td></tr>
  <tr><td>Nacht · 22–06 Uhr</td><td>über 55 dB(A) außen</td></tr>
  <tr><td>Nacht · Häufigkeit</td><td>6 × 57 dB(A) innen</td></tr></tbody></table>
  <p>Tag und Nacht beziehen sich auf den äquivalenten Dauerschallpegel LAeq. Nachts zählt zusätzlich die Kontur für im Mittel mehr als sechs Überschreitungen von 57 dB(A) innen pro Nacht. Das Modell setzt 15 dB Pegeldifferenz zwischen außen und innen an. Die äußere Umhüllung beider Nachtkonturen bestimmt die Zone.</p>
  <p>DFLD-Spitzen, der mit Abend- und Nachtzuschlägen berechnete Lden und der Gesamtlärm Leq3 sind andere Größen. Auch eine Nacht mit mehreren Hinweisen ist keine amtliche Beurteilung. Für ein Grundstück zählen die festgesetzten Karten und gegebenenfalls weitergehende Regeln aus der Planfeststellung.</p>
  <p><a target="_blank" rel="noreferrer" href="https://www.gesetze-im-internet.de/flul_rmg/__2.html">§ 2 FluLärmG</a> · <a target="_blank" rel="noreferrer" href="https://www.gesetze-im-internet.de/flul_rmg/anlage.html">Berechnung</a> · <a target="_blank" rel="noreferrer" href="https://www.umwelt.sachsen.de/larmschutz-durch-siedlungssteuerung-20231.html">Schutzkarten Sachsen</a> · <a target="_blank" rel="noreferrer" href="https://revosax.sachsen.de/vorschrift/12229.1">Landesverordnung</a> · Stand 13.12.2026</p>
</details>
<details id="contact"><summary>Fluglärm melden</summary>
  <p>Für Beschwerden und Fragen zur Zuordnung von Flügen ist der <a target="_blank" rel="noreferrer" href="https://www.mobilitaet.sachsen.de/fluglaermschutzbeauftragter-4146.html">Fluglärmschutzbeauftragte für Sachsen und Sachsen-Anhalt</a> erreichbar unter <a href="mailto:flsb@smil.sachsen.de">flsb@smil.sachsen.de</a>.</p>
  <p>Wähle im Diagramm den Tag und im Tagesprofil „E-Mail entwerfen“. Prüfe die Messdaten im Mailprogramm und ergänze Ort, Wahrnehmung und Kontaktdaten. Nur du versendest die Nachricht.</p>
</details>`;
class NoiseCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.offset=0;
    this.mode='count';
    this.shadowRoot.addEventListener('click', e=>{
      const button=e.target.closest('button');
      if(!button) return;
      if(button.id==='menu') {
        this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));
        return;
      }
      const {offset,mode,code}=button.dataset;
      if(button.id==='choose') this.choose=!this.choose;
      if(mode) this.mode=mode;
      if(offset!==undefined) this.offset=Number(offset);
      if(code) {
        const picked=this.filtered();
        if(picked.includes(code)&&picked.length===1) return;
        this.choice=picked.includes(code)?picked.filter(x=>x!==code):[...picked,code];
        try { localStorage.setItem(this.pref,JSON.stringify(this.choice)); } catch {}
      }
      this.render();
      this.shadowRoot.getElementById(button.id)?.focus({preventScroll:true});
    });
  }
  setConfig(config) {this.config=config}
  getCardSize(){return 18}
  connectedCallback(){this.timer=setInterval(()=>this.render(),60000)}
  disconnectedCallback(){clearInterval(this.timer)}
  set hass(hass) {
    const ids=Object.keys(hass.states).filter(id=>id.endsWith('_messtag')||hass.states[id].attributes.dfld_station);
    const entries=ids.map(id=>hass.states[id]).filter(e=>e.attributes.dfld_station);
    if(this.entries && entries.length===this.entries.length && entries.every((x,i)=>x===this.entries[i])) return;
    this.entries=entries;
    this.enabled=entries.find(e=>e.state!=='unavailable')?.attributes.dfld_enabled||entries[0]?.attributes.dfld_enabled||['055','053'];
    this.pref='dfld-view-'+hass.user?.id+'-'+this.enabled.join('-');
    try { this.choice=JSON.parse(localStorage.getItem(this.pref)); } catch {this.choice=null}
    this.render();
  }
  filtered(){
    const available=stations.map(s=>s[0]).filter(c=>this.enabled.includes(c));
    const selected=available.filter(c=>this.choice?.includes(c));
    return selected.length?selected:available;
  }
  render() {
    if(!this.entries) return;
    const now=new Date(),today=dayKey(0,now),selected=dayKey(this.offset,now);
    const picked=this.filtered();
    const data=stations.filter(([code])=>picked.includes(code)).map(([code,name],i)=>{
      const entity=this.entries.find(e=>e.attributes.dfld_station===code);
      const attr=entity?.attributes;
      const days={...attr?.dfld_days};
      if(entity?.state===today && attr?.dfld_current?.date===today) days[today]=attr.dfld_current;
      return {code,name,color:colors[i],days,limits:attr?.dfld_limits||[70,60]};
    });
    if(!data.length) return;
    const dates=Array.from({length:8},(_,i)=>dayKey(i-7,now));
    const modes={count:'Überflüge',peak:'Spitzenpegel',aircraft_lden:'Fluglärm Lden'};
    const max=Math.max(1,...data.flatMap(s=>dates.map(k=>s.days[k]?.[this.mode]||0)));
    const bars=dates.map((k,i)=>{
      const pair=data.map(({days,color})=>{
        const value=days[k]?.[this.mode];
        return `<div class="bar" style="--c:${color};height:${Number.isFinite(value)?Math.max(1,80*value/max):0}%"><span>${num(value)}</span></div>`;
      }).join('');
      return `<button id="day${i}" class="day" data-offset="${i-7}" aria-pressed="${selected===k}" aria-label="${short(k)} ${data.map(s=>s.name+' '+num(s.days[k]?.[this.mode])).join(', ')}"><div class="bars">${pair}</div><small>${i===7?'Heute':short(k)}</small></button>`;
    }).join('');
    const panel=this.localName==='leipzig-noise-panel';
    const root=this.shadowRoot;
    const open=[...root.querySelectorAll('details[open]')].map(e=>e.id);
    const scroll=[...root.querySelectorAll('.panel,.scroll,.events')].map(e=>[e.scrollLeft,e.scrollTop]);
    const choices=stations.filter(([c])=>this.enabled.includes(c)).map(([c,name])=>
      `<button id="s${c}" data-code="${c}" aria-pressed="${picked.includes(c)}">${picked.includes(c)?'✓ ':''}${name}</button>`).join('');
    const flags=data.flatMap(s=>hoursOf(s.days[selected],s.limits).filter(a=>a.flag).map(a=>
      `<div class="row event"><span>${s.name} · ${a.i} Uhr · ${db(a.peak)} über ${db(a.limit)}</span><a href="${draft(s,selected,a)}">E-Mail entwerfen</a></div>`));
    const width=Math.max(296,8*data.length*(this.mode==='aircraft_lden'?32:20));
    const markup=`<main lang="de">
      <div class="row"><div><h1>Fluglärm Leipzig</h1><p>${short(today)}${today.slice(0,4)} · DFLD alle 15 Min.</p></div>
      <button id="choose" class="pick" aria-expanded="${!!this.choose}"><ha-icon icon="mdi:tune-variant"></ha-icon>Messpunkte</button></div>
      ${this.choose?`<section><h3>In diesem Browser anzeigen</h3><div class="controls">${choices}</div><p class="sep">Weitere Messpunkte und Prüfwerte unter <a href="/config/integrations/integration/leipzig_fluglaerm">Fluglärm Leipzig → Konfigurieren</a></p></section>`:''}
      ${compare(data,now)}
      <section><div class="row"><h2>Sieben Tage und heute</h2><small>${this.mode==='count'?'Anzahl':'dB(A)'}</small></div>
      <div class="controls">${Object.entries(modes).map(([m,label])=>`<button id="m${m}" data-mode="${m}" aria-pressed="${m===this.mode}">${label}</button>`).join('')}</div>
      <div class="legend">${data.map(s=>dot(s.name,s.color)).join('')}</div>
      <div class="scroll"><div class="days" style="--w:${width}px;--bw:${72/data.length}%">${bars}</div></div></section>
      <h2 class="profile">Tagesprofil · ${short(selected)}${selected.slice(0,4)}</h2>
      <p>Persönliche Prüfwerte · tags über ${db(data[0].limits[0])}, nachts über ${db(data[0].limits[1])}</p>
      ${flags.length?`<section><h3 style="color:#f5ba70">Prüfwert überschritten</h3>${flags.join('')}<p>Hinweis zur Prüfung, kein Nachweis eines Rechtsverstoßes</p></section>`:''}
      ${law}
      ${data.map(s=>profile(s,selected,now)).join('')}
      <footer>Ortszeit Leipzig · Der DFLD ordnet Geräusche automatisch zu. Ein Strich steht für fehlende Werte. Der Stundenpegel ist das Maximum aller erkannten Ereignisse dieser Stunde. Leq3 umfasst alle Geräusche. Die letzte Nacht ist die letzte abgeschlossene Zeitspanne von 22 bis 06 Uhr.</footer>
    </main>`;
    root.innerHTML='<style>'+styles+'</style>'+(panel?`<div class="panel"><header><button id="menu" aria-label="Menü öffnen"><ha-icon icon="mdi:menu"></ha-icon></button>Fluglärm</header>${markup}</div>`:markup);
    open.forEach(id=>{root.getElementById(id).open=true});
    root.querySelectorAll('.panel,.scroll,.events').forEach((el,i)=>{if(scroll[i])el.scrollTo(...scroll[i])});
  }
}
if(!customElements.get('leipzig-noise-card')) {
  customElements.define('leipzig-noise-card',NoiseCard);
  customElements.define('leipzig-noise-panel',class extends NoiseCard {});
  window.customCards=window.customCards||[];
  window.customCards.push({type:'leipzig-noise-card',name:'Fluglärm Leipzig',description:'Letzte Nacht, heute und sieben Tage im Vergleich'});
}
