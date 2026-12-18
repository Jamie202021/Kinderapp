'use strict';
module.exports = (nonce,ready,authenticated,expires,storage)=>`<!doctype html>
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
.table{overflow-x:auto}table{border-collapse:collapse;text-align:left;width:100%}
td,th{white-space:nowrap;padding:14px 10px;border-bottom:1px solid #ebe8f4}
th{color:#62587a;background:#f7f6fb;font-size:14px}td:first-child{font:600 16px monospace}
[role=alert]{color:#a42833;font-weight:600}
</style></head>
<body><header><span>🦊 Lernfuchs</span><a href="/">Zur Lernwelt</a></header>
<main>${!authenticated?`<section id="entry"><strong>PROFILVERWALTUNG</strong>
<h1>Admin-Anmeldung</h1>
${ready?`<form id="login"><label>Benutzername<input id="user" autocomplete="username" required></label>
<label>Passwort<input id="password" type="password" autocomplete="current-password" required maxlength="256"></label>
<button>Anmelden</button></form><p>Für die lokalen Kinderprofile öffne «Für Erwachsene» in der Lernwelt.</p>`:
(storage ? '<p>Die zentrale Anmeldung ist noch nicht eingerichtet. Die Lernwelt bleibt verfügbar.</p>' : '<p>Der Profilspeicher ist derzeit nicht verfügbar.</p>')}
<p id="error" role="alert"></p></section>`:
`<section id="panel"><div class="row"><strong>LERNFUCHS / ADMIN</strong><button id="logout">Abmelden</button></div>
<h1>Freigegebene Profile</h1><p>Die Angaben stammen vom Zeitpunkt der Freigabe. Einträge verfallen nach 30 Tagen. Alle Zeiten gelten für Zürich.</p>
<div class="row"><p id="count" role="status">Profile werden geladen …</p><button id="refresh">Aktualisieren</button></div>
<p id="error" role="alert"></p><div class="table"><table><thead><tr><th>Profilcode</th><th>Avatar</th><th>Alter</th><th>Freigegeben</th><th>Ablauf</th></tr></thead>
<tbody id="rows"></tbody></table></div></section>`}</main>
<script nonce="${nonce}">
'use strict';
const $=id=>document.getElementById(id);
const post=(action,data)=>fetch('/api/admin/'+action,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)});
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
  async function load(){
    $('rows').replaceChildren(); $('error').textContent='';$('refresh').disabled=true;
    try{
      const r=await fetch('/api/admin/profiles',{cache:'no-store'});
      if(r.status===401) return location.replace('/admin');
      if(!r.ok)throw Error();
      const {records}=await r.json();
      $('count').textContent=records.length===1?'1 Profil':records.length+' Profile';
      for(const p of records){
        const row=$('rows').insertRow();
        for(const value of [p.code,p.avatar,p.band+' Jahre',format.format(p.created),format.format(p.created+2592000000)])
          row.insertCell().textContent=value;
      }
    }catch{$('count').textContent='';$('error').textContent='Profile konnten nicht geladen werden.';}
    finally{$('refresh').disabled=false}
  }
  $('refresh').onclick=load;
  $('logout').onclick=async()=>{
    $('rows').replaceChildren(); $('count').textContent='';
    try{if(!(await post('logout',{})).ok) throw Error(); location.replace('/admin')}
    catch{$('error').textContent='Abmelden fehlgeschlagen. Bitte erneut versuchen.'}
  };
  const remaining=${Math.max(0,expires-Date.now())};
  setTimeout(()=>{ $('panel').hidden=true;location.replace('/admin') },remaining);
  window.addEventListener('pagehide',()=>{$('rows').replaceChildren();$('panel').hidden=true});
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
  load();
}
</script></body></html>`;
