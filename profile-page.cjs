'use strict';
module.exports = (nonce,ready,authenticated,expires,storage,setup)=>`<!doctype html>
<html lang="de-CH"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lernfuchs · Profilverwaltung</title>
<style nonce="${nonce}">
*{box-sizing:border-box}
body{margin:0;background:#f5f4fb;color:#292244;font:16px/1.5 system-ui,sans-serif}
header,main{max-width:980px;width:92%;margin:auto}
header,.row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
header{padding:24px 0;font-weight:800;font-size:21px}
a{color:#5133a2;font-size:15px}
section{background:white;border:1px solid #e5e0f4;box-shadow:0 16px 42px #3325660a;padding:clamp(18px,4vw,36px);border-radius:24px;margin:24px auto}
#entry{max-width:450px;margin:6vh auto}
h1{font-size:clamp(24px,4vw,32px);letter-spacing:-.03em;line-height:1.18;margin:8px 0 16px}
p{color:#58516f;margin:12px 0}
strong{color:#6740c5;font-size:13px;letter-spacing:.08em}
label{display:block;font-weight:650;margin:16px 0}
input,button{width:100%;border-radius:12px;padding:12px;font:inherit}
input{border:1px solid #cfc8e0;margin-top:5px;color:#292244}
button{background:#6039b7;color:#fff;border:none;font-weight:bold;cursor:pointer}
button:disabled{opacity:.6}
.row button{width:auto;font-size:15px;padding:10px 16px}
.record{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:18px 0;border-top:1px solid #eeeaf6;flex-wrap:wrap;overflow-wrap:anywhere}
.record button{width:auto;background:#fff0ef;color:#a42833;font-size:14px}
small{display:block;color:#58516f;margin-top:4px}
h2{font-size:21px;margin:28px 0 6px}
[role=alert]{color:#a42833;font-weight:600}
</style></head>
<body><header><span>🦊 Lernfuchs</span><a href="/">Zur Lernwelt</a></header>
<main>${!authenticated?`<section id="entry"><strong>PROFILVERWALTUNG</strong>
<h1>Admin-Anmeldung</h1>
${ready?`<form id="login"><label>Benutzername<input id="user" autocomplete="username" required></label>
<label>Passwort<input id="password" type="password" autocomplete="current-password" required maxlength="256"></label>
<button>Anmelden</button></form><p>Für die lokalen Kinderprofile öffne «Für Erwachsene» in der Lernwelt.</p>`:
(setup ? '<form id="setup"><p>Richte das Konto <b>Admin</b> mit deinem einmaligen Einrichtungscode ein.</p><label>Einrichtungscode<input type="password" id="code" required autocomplete="off"></label><label>Neues Passwort · mindestens 16 Zeichen<input id="password" type="password" autocomplete="new-password" required minlength="16" maxlength="256"></label><label>Passwort wiederholen<input id="repeat" type="password" autocomplete="new-password" required></label><button>Admin einrichten</button></form>' : storage ? '<p>Die zentrale Anmeldung ist noch nicht eingerichtet. Die Lernwelt bleibt verfügbar.</p>' : '<p>Der Profilspeicher ist derzeit nicht verfügbar.</p>')}
<p id="error" role="alert"></p></section>`:
`<section id="panel"><div class="row"><strong>LERNFUCHS / ADMIN</strong><button id="logout">Abmelden</button></div>
<div class="row"><h1>Profilverwaltung</h1><button id="refresh">Aktualisieren</button></div>
<p id="error" role="alert"></p>
<h2>In diesem Browser</h2><p>Elternkonten und Kinder auf diesem Gerät. Beim Löschen eines Kindes bleibt das Elternkonto erhalten.</p><div id="local"></div>
<h2>Freigegebene Profile auf Railway</h2><p>Stand bei der Freigabe · 30 Tage gültig · Zeit in Zürich. Ohne gesonderte Zustimmung siehst du nur die Altersgruppe und keine Namen.</p>
<p id="count" role="status">Laden …</p><div id="rows"></div></section>`}</main>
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
      $('count').textContent=records.length===1?'1 Freigabe':records.length+' Freigaben';
      for(const p of records){
        line('rows',p.avatar+' '+(p.child||'Ohne Namen')+' · '+(p.age??p.band)+' Jahre',
          (p.parent?'Elternkonto · '+p.parent+' · ':'')+p.code+' · '+format.format(p.created)+' bis '+format.format(p.created+2592000000),
          'Freigabe löschen',async()=>{
            if(!confirm('Freigabe '+p.code+' auf Railway löschen? Das Kinderprofil auf dem Gerät bleibt erhalten.')) return;
            const response=await post('delete',{code:p.code,created:p.created});
            if(response.status===401) return location.replace('/admin');
            if(!response.ok) throw Error();
            return true;
          });
      }
    }catch{if(request!==generation)return;$('count').textContent='';$('error').textContent='Profile konnten nicht geladen werden.';}
    finally{if(request===generation){$('panel').hidden=false;$('refresh').disabled=false}}
  }
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('lf-admin'):null;
  let generation=0,closed=false;
  function hide(){
    generation++;
    $('panel').hidden=true;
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
