'use strict';
module.exports = (nonce,ready,authenticated,expires,storage,setup)=>`<!doctype html>
<html lang="de-CH"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lernfuchs · Profilverwaltung</title>
<style nonce="${nonce}">
*{box-sizing:border-box}
:root{--ink:#163435;--muted:#536869;--green:#116457;--line:#dce5e2}
body{margin:0;background:#f4f6f2;color:var(--ink);font:16px/1.5 "Segoe UI",system-ui,sans-serif}
header,main{width:min(1080px,92%);margin:auto}
header,.row,.brand,.tools,h2{display:flex;align-items:center;gap:12px}
header,.row{justify-content:space-between;flex-wrap:wrap}
header{padding:22px 0;border-bottom:1px solid var(--line)}
.brand{font-size:22px;font-weight:800;letter-spacing:-.7px;gap:7px}
a{font-size:14px;color:var(--muted);text-underline-offset:4px}
#entry,.card{background:white;border:1px solid var(--line);border-radius:24px;overflow:hidden;box-shadow:0 12px 32px #193b3408}
#entry{max-width:880px;display:grid;grid-template-columns:44% 1fr;margin:7vh auto 32px}
aside{position:relative;background:#205951;color:#fff;padding:38px 34px 236px}
.art{position:absolute;bottom:0;left:0;width:100%;height:236px}
aside span{font-size:32px;font-weight:700;letter-spacing:-1px;line-height:1.15}
aside p{color:#d0e8dc}
.form{padding:clamp(24px,4vw,48px);align-self:center}
h1{margin:5px 0 14px;letter-spacing:-1.2px;line-height:1.14;font-size:clamp(28px,4vw,38px)}
strong{color:var(--green);font-size:12px;letter-spacing:1.8px}
p,small{color:var(--muted);font-size:14px;margin:10px 0}
label{display:block;font-size:14px;font-weight:600;margin:16px 0}
input,button{width:100%;border-radius:12px;padding:12px 14px;font:inherit;min-height:44px}
input{border:1px solid #b8cbc5;color:var(--ink);background:#fcfdfc;font-size:16px;font-weight:400}
label input{margin-top:6px}
button{color:white;background:var(--green);border:1px solid transparent;cursor:pointer;font-weight:650}
button:hover{filter:brightness(.92)}
:focus-visible{outline:3px solid #c1762a;outline-offset:3px}
button:disabled{opacity:.6}
.form p:last-of-type:not(:empty){margin:16px 0 0}
[role=alert]{color:#a42833;font-weight:600}
[hidden],p:empty{display:none!important}
#panel{padding:36px 0}
.row button,.tools button,.record button{width:auto;background:white;color:var(--green);border-color:var(--line);font-size:14px}
.tools{margin:14px 0 22px}
.tools input{max-width:500px;margin-right:auto}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:start}
.card{min-width:0;padding:24px}
h2{margin:0;font-size:20px;letter-spacing:-.4px;justify-content:space-between}
.badge{background:#e3f2e9;color:#135748;padding:4px 10px;border-radius:20px;font-size:13px;white-space:nowrap}
.card+.card .badge{background:#fff0d9;color:#87420f}
.record{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-top:1px solid var(--line);padding:17px 0;overflow-wrap:anywhere}
.record>div{flex:1 1 180px;min-width:0}
.record:last-child{padding-bottom:0}
.record button{color:#9b3d32;background:#fff;border-color:#eededb;padding:8px 10px;font-size:13px}
.record button:hover{background:#fff1ec}
small{white-space:pre-line;display:block;margin:4px 0 0;line-height:1.5}
#local,#rows{margin-top:18px}
@media(max-width:850px){.cards{grid-template-columns:1fr}.card{padding:20px}}
@media(max-width:680px){
header{padding:14px 0}.brand{font-size:19px}
#entry{display:block;margin:20px auto;max-width:460px}
aside{height:clamp(138px,42vw,188px);padding:0}aside span,aside p{display:none}.art{height:100%;object-fit:cover}
#panel{padding:22px 0}.row{gap:4px}.tools{gap:6px}.tools input{min-width:0}
.card{padding:18px}h2{font-size:18px}.record{gap:6px}.record>div{flex-basis:155px}
.row button,.tools button{padding:10px}.cards{gap:14px}
}
</style></head>
<body><header><span class="brand"><svg width="40" height="40" viewBox="0 0 60 60" aria-hidden="true"><path fill="#e96328" d="M5 5Q12 5 23 14Q30 12 37 14Q48 5 55 5L53 29Q65 39 44 47L30 56 16 47Q-5 39 7 29Z"/><path fill="#8b3417" d="M10 12L20 18 11 25ZM50 12L40 18 49 25Z"/><path fill="#fff1d9" d="M5 34Q24 28 30 47Q36 28 55 34Q53 43 30 55Q7 43 5 34"/><path stroke="#1e3535" stroke-width="4" stroke-linecap="round" d="M21 29v2m18-2v2M28 46h4l-2 2z"/></svg>Lernfuchs</span><a href="/">← Zur Lernwelt</a></header>
<main>${!authenticated?`<section id="entry"><aside><span>Die Lernwelt<br>im Blick.</span><p>Elternkonten, Kinderprofile und Freigaben an einem Ort.</p><svg aria-hidden="true" class="art" viewBox="0 0 440 270" preserveAspectRatio="xMidYMid slice">
<defs><g id="fir"><path d="M0 0L-12 25H-7L-19 45H-11L-24 67H-3V78H3V67H24L11 45H19L7 25H12Z"/></g></defs>
<circle cx="300" cy="83" r="50" fill="#ffbc67"/>
<path stroke="#e8f3dc" stroke-linecap="round" fill="none" stroke-width="3" d="M121 53q9-1 12 7q4-8 13-7m26-19q6 0 9 5q4-5 10-5"/>
<path fill="#609e91" d="M0 145L85 79 154 145 233 64 322 151 407 87 440 117V270H0"/>
<path fill="#e0efdc" d="M191 107L233 64 274 104 247 93 237 101 223 89ZM54 103L85 79 112 105 84 93 78 100Z"/>
<path fill="#38786d" d="M0 107Q75 113 213 178Q306 111 440 138V270H0"/>
<g fill="#24564f"><use href="#fir" transform="translate(355 98) scale(1.3)"/><use href="#fir" x="310" y="133"/><use href="#fir" x="80" y="103"/><use href="#fir" x="123" y="132"/></g>
<path fill="#17433f" d="M0 139Q130 153 227 204Q325 168 440 167V270H0"/>
<g fill="#102f31"><use href="#fir" transform="translate(24 74) scale(2.3)"/><use href="#fir" transform="translate(403 102) scale(1.9)"/><use href="#fir" x="370" y="176"/><path d="M0 202Q170 252 440 183V270H0"/></g>
<path fill="#ffe4a8" d="M205 200Q326 203 248 220T324 270H169Q136 242 210 229T205 200"/>
</svg></aside><div class="form"><strong>VERWALTUNG</strong><h1>${setup?"Zugang einrichten":"Anmelden"}</h1>
${ready?`<form id="login"><label>Benutzername<input id="user" autocapitalize="none" spellcheck="false" autocomplete="username" required></label>
<label>Passwort<input id="password" type="password" autocomplete="current-password" required maxlength="256"></label>
<button>Anmelden</button></form><p>Hier melden sich nur Administratoren an.</p>`:
(setup ? '<form id="setup"><p>Richte das Konto <b>Admin</b> mit deinem einmaligen Einrichtungscode ein.</p><label>Einrichtungscode<input type="password" id="code" required autocomplete="off"></label><label>Neues Passwort · mindestens 16 Zeichen<input id="password" type="password" autocomplete="new-password" required minlength="16" maxlength="256"></label><label>Passwort wiederholen<input id="repeat" type="password" autocomplete="new-password" required></label><button>Admin einrichten</button></form>' : storage ? '<p>Die zentrale Anmeldung ist noch nicht eingerichtet. Die Lernwelt bleibt verfügbar.</p>' : '<p>Der Profilspeicher ist derzeit nicht verfügbar.</p>')}
<p><a href="/app#elternkonto">Elternkonto erstellen</a> · Ohne Admin-Anmeldung</p><p id="error" role="alert"></p></div></section>`:
`<section id="panel"><div class="row"><div><strong>VERWALTUNG</strong><h1>Profile</h1></div><button id="logout">Abmelden</button></div>
<div class="tools"><input type="search" id="search" autocomplete="off" aria-label="Profile durchsuchen" placeholder="Name oder Profilcode"><button id="refresh">Aktualisieren</button></div>
<p id="error" role="alert"></p>
<div class="cards"><section class="card"><h2>In diesem Browser <span class="badge" id="localCount"></span></h2>
<p>Hier siehst du lokale Elternkonten und die Kinder des angemeldeten Kontos.</p><div id="local"></div><p id="localEmpty" role="status"></p></section>
<section class="card"><h2>Freigegebene Profile <span class="badge" id="count" role="status">…</span></h2>
<p>Freigaben auf Railway laufen nach 30 Tagen ab. Zeiten gelten für Zürich.</p><div id="rows"></div><p id="rowsEmpty" role="status"></p></section></div></section>`}</main>
<script nonce="${nonce}">
'use strict';
const $=id=>document.getElementById(id);
const post=(action,data)=>fetch('/api/admin/'+action,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
if($('setup')) $('setup').onsubmit=async event=>{
  event.preventDefault();
  const btn=event.target.querySelector('button');btn.disabled=true;
  try{
    if($('password').value!==$('repeat').value) return $('error').textContent='Die Passwörter stimmen nicht überein.';
    const r=await post('setup',{code:$('code').value.trim(),password:$('password').value});
    if(r.ok) return location.replace('/admin');
    $('error').textContent=r.status===429?'Bitte warte einige Minuten.':'Code und Passwort prüfen oder Seite neu laden.';
  }catch{$('error').textContent='Verbindung fehlgeschlagen.'}
  finally{event.target.reset();btn.disabled=false}
};
if($('login')) $('login').onsubmit=async event=>{
  event.preventDefault();
  const btn=event.target.querySelector('button');btn.disabled=true;
  $('error').textContent='';
  try{
    const r=await post('login',{user:$('user').value.trim(),password:$('password').value});
    if(r.ok) return location.replace('/admin');
    $('error').textContent=r.status===429?'Bitte warte einige Minuten.':'Anmeldung fehlgeschlagen.';
  }catch{$('error').textContent='Verbindung fehlgeschlagen.'}
  finally{$('password').value='';btn.disabled=false;}
};
if($('panel')){
  const format=new Intl.DateTimeFormat('de-CH',{timeZone:'Europe/Zurich',dateStyle:'medium',timeStyle:'short'});
  const key='lernwelt-v2';
  function line(container,title,detail,label,action){
    const row=document.createElement('div'),copy=document.createElement('div');
    row.className='record';
    const heading=document.createElement('b'),desc=document.createElement('small');
    heading.textContent=title;desc.textContent=detail;copy.append(heading,desc);row.append(copy);
    if(action){
      const button=document.createElement('button');
      button.textContent=label;
      button.onclick=async()=>{
        button.disabled=true;
        try {if(await action()) await load()}
        catch {alert('Löschen fehlgeschlagen. Bitte aktualisieren und erneut prüfen.')}
        finally {button.disabled=false}
      };
      row.append(button);
    }
    $(container).append(row);
  }
  function age(birth){
    const [y,m,d]=String(birth).split('-').map(Number),now=new Date();
    const years=now.getFullYear()-y-Number(now.getMonth()+1<m || (now.getMonth()+1===m && now.getDate()<d));
    return years>=0 && years<120?years+' Jahre':'Alter unbekannt';
  }
  function localList(){
    const snapshot=localStorage.getItem(key);
    const root=JSON.parse(snapshot);
    if(root){
      const families=[root,...(root.otherAccounts||[])];
      for(const family of families){
        if(family!==root){
          line('local',family.admin.username,'Abgemeldet · Für Details im Elternkonto anmelden');
          continue;
        }
        const parent=family.admin?.username || 'Ohne Konto';
        if(!family.children.length && family.admin?.verifier) line('local',parent,'Keine Kinder');
        for(const c of family.children){
          const shareKey='lf-railway-share-v1:'+c.id;
          const raw=localStorage.getItem(shareKey);
          const entry=JSON.parse(raw);
          const live=entry && (!entry.expires || entry.expires>Date.now());
          line('local',c.avatar+' '+c.name+' · '+age(c.birthdate),'Elternkonto · '+parent,'Kind löschen',async()=>{
            if(!confirm('«'+c.name+'» bei «'+parent+'» mit Lernfortschritt aus diesem Browser löschen?'+(live?' Die Freigabe wird ebenfalls widerrufen.':''))) return;
            const unchanged=()=>localStorage.getItem(key)===snapshot && localStorage.getItem(shareKey)===raw;
            if(!(await fetch('/api/admin/profiles',{cache:'no-store'})).ok) return location.replace('/admin');
            if(!unchanged() || !c.id || families.flatMap(f=>f.children).filter(x=>x.id===c.id).length!==1) throw Error();
            if(live){
              if(!entry.code) throw Error();
              const r=await fetch('/api/profiles/revoke',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:entry.key})});
              if(!r.ok || !unchanged()) throw Error();
            }
            const next=JSON.parse(snapshot);
            const target=[next,...(next.otherAccounts||[])][families.indexOf(family)];
            target.children=target.children.filter(x=>x.id!==c.id);
            if(target.activeChildId===c.id) target.activeChildId='';
            localStorage.setItem(key,JSON.stringify(next));
            for(const prefix of ['lernwelt-v2:child:','lernpip-v1:child:','lernwelt-backup:','lf-railway-share-v1:']) localStorage.removeItem(prefix+c.id);
            return true;
          });
        }
      }
    }
    if(!$('local').childElementCount) $('local').textContent='Hier sind keine Profile gespeichert.';
  }
  function filterProfiles(){
    const needle=$('search').value.trim().toLocaleLowerCase('de-CH');
    for(const id of ['local','rows']){
      const list=$(id);
      let visible=0;
      for(const row of list.children){
        row.hidden=!row.firstChild.textContent.toLocaleLowerCase('de-CH').includes(needle);
        if(!row.hidden)visible++;
      }
      $(id==='local'?'localCount':'count').textContent=needle?visible+' / '+list.childElementCount:String(visible);
      $(id+'Empty').textContent=(visible || (list.textContent && !list.childElementCount))?'':needle?'Keine Treffer für diese Suche.':id==='rows'?'Noch keine Freigaben.':'Keine lokalen Profile.';
    }
  }
  $('search').addEventListener('input',filterProfiles);
  async function load(){
    if(closed || document.hidden)return;
    const request=++generation;
    $('rows').replaceChildren();$('local').replaceChildren();$('error').textContent='';$('refresh').disabled=true;
    try{
      const r=await fetch('/api/admin/profiles',{cache:'no-store'});
      if(r.status===401) return location.replace('/admin');
      if(!r.ok)throw Error();
      const {records}=await r.json();
      if(request!==generation || closed || document.hidden)return;
      try{localList()}catch{$('local').textContent='Lokale Profile konnten nicht gelesen werden.'}

      for(const p of records){
        line('rows',p.avatar+' '+(p.child||'Ohne Namen')+' · '+(p.age??p.band)+' Jahre',
          (p.parent?'Elternkonto · '+p.parent+'\\n':'')+'Code · '+p.code+'\\nSeit '+format.format(p.created)+'\\nBis '+format.format(p.created+2592000000),
          'Freigabe löschen',async()=>{
            if(!confirm('Freigabe '+p.code+' auf Railway löschen? Das Kinderprofil auf dem Gerät bleibt erhalten.')) return;
            const response=await post('delete',{code:p.code,created:p.created});
            if(response.status===401) return location.replace('/admin');
            if(!response.ok) throw Error();
            return true;
          });
      }
      filterProfiles();
    }catch{if(request!==generation)return;$('count').textContent='';$('error').textContent='Profile konnten nicht geladen werden.';}
    finally{if(request===generation){$('panel').hidden=false;$('refresh').disabled=false}}
  }
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('lf-admin'):null;
  let generation=0,closed=false;
  function hide(){
    generation++;
    $('panel').hidden=true;
    $('search').value='';
    $('localCount').textContent='';
    $('local').replaceChildren();
    $('rows').replaceChildren();
    $('count').textContent='';
  }
  function leave(){
    if(closed)return;
    closed=true;
    hide();
    location.replace('/admin');
  }
  if(channel) channel.onmessage=e=>{if(e.data==='logout') leave()};
  window.addEventListener('storage',e=>{if(e.key==='lf-admin-logout') leave()});
  $('refresh').onclick=load;
  $('logout').onclick=async()=>{
    closed=true;
    hide();
    try{
      if(!(await post('logout',{})).ok) throw Error();
      channel?.postMessage('logout');
      try { localStorage.setItem('lf-admin-logout',String(Date.now())) } catch {}
      location.replace('/admin');
    }catch{
      closed=false;
      $('panel').hidden=false;
      $('error').textContent='Abmelden fehlgeschlagen. Bitte erneut versuchen.';
    }
  };
  const remaining=${Math.max(0,expires-Date.now())};
  setTimeout(leave,remaining);
  window.addEventListener('pagehide',hide);
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
  document.addEventListener('visibilitychange',()=>{
    if(closed)return;
    if(document.hidden)hide();
    else load();
  });
  if(!document.hidden)load();
}
</script></body></html>`;
