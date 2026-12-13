/* Client Supabase per Verde Pubblico Grumo Nevano.
   Solo publishable key nel browser; autorizzazioni applicate dal database via RLS. */
(function(){
  'use strict';
  const URL='https://yurdowfqxotcaxurtpje.supabase.co';
  const KEY='sb_publishable_YxJyOzuU3DYfrHSEZP-OFA_1V7zS092';
  const SESSION_KEY='gvn_supabase_session';
  let session=null, user=null, profile=null, syncTimer=null, syncing=Promise.resolve();

  function readSession(){
    try{return JSON.parse(localStorage.getItem(SESSION_KEY)||'null');}catch(_){return null;}
  }
  function saveSession(value){
    session=value;
    if(value)localStorage.setItem(SESSION_KEY,JSON.stringify(value));
    else localStorage.removeItem(SESSION_KEY);
  }
  async function refresh(){
    if(!session?.refresh_token)throw new Error('Sessione scaduta. Accedi di nuovo.');
    const r=await fetch(URL+'/auth/v1/token?grant_type=refresh_token',{
      method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({refresh_token:session.refresh_token})
    });
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.msg||data.message||data.error_description||'Sessione scaduta.');
    saveSession(data);return data;
  }
  async function request(path,options={},retry=true){
    const headers={apikey:KEY,'Content-Type':'application/json',...(options.headers||{})};
    headers.Authorization='Bearer '+(session?.access_token||KEY);
    const r=await fetch(URL+path,{...options,headers});
    if(r.status===401&&retry&&session?.refresh_token){
      await refresh();return request(path,options,false);
    }
    const raw=await r.text();
    let data=null;try{data=raw?JSON.parse(raw):null;}catch(_){data=raw;}
    if(!r.ok)throw new Error(data?.message||data?.msg||data?.error_description||('Richiesta non riuscita ('+r.status+').'));
    return data;
  }
  async function signIn(email,password){
    const r=await fetch(URL+'/auth/v1/token?grant_type=password',{
      method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({email,password})
    });
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(data.msg||data.message||data.error_description||'Credenziali non valide.');
    saveSession(data);return finishSession();
  }
  async function finishSession(){
    if(!session?.access_token)throw new Error('Sessione non disponibile.');
    user=await request('/auth/v1/user');
    const rows=await request('/rest/v1/profiles?select=id,full_name,role&id=eq.'+encodeURIComponent(user.id));
    profile=Array.isArray(rows)?rows[0]:null;
    if(!profile)throw new Error('Profilo non trovato. Contatta il supervisore.');
    return {user,profile};
  }
  async function signOut(){
    try{if(session?.access_token)await request('/auth/v1/logout',{method:'POST'},false);}catch(_){}
    saveSession(null);user=null;profile=null;
    location.reload();
  }
  function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function ensureGate(){
    if(document.getElementById('gvn-auth-gate'))return;
    const gate=document.createElement('div');gate.id='gvn-auth-gate';
    gate.innerHTML='<div class="gvn-auth-card"><div class="gvn-auth-mark">🌿</div><h1>Verde Pubblico</h1><p class="gvn-auth-sub">Grumo Nevano · Accesso riservato</p><form id="gvn-auth-form"><label for="gvn-email">Email</label><input id="gvn-email" type="email" autocomplete="username" required><label for="gvn-password">Password</label><input id="gvn-password" type="password" autocomplete="current-password" required><button id="gvn-auth-submit" type="submit">Accedi</button><p id="gvn-auth-message" role="status" aria-live="polite"></p></form><small>Account creati dal responsabile del progetto.</small></div>';
    document.body.appendChild(gate);
    const form=gate.querySelector('#gvn-auth-form');
    form.addEventListener('submit',async e=>{
      e.preventDefault();
      const btn=gate.querySelector('#gvn-auth-submit'),msg=gate.querySelector('#gvn-auth-message');
      btn.disabled=true;btn.textContent='Accesso in corso…';msg.textContent='';
      try{
        const result=await signIn(gate.querySelector('#gvn-email').value.trim(),gate.querySelector('#gvn-password').value);
        await activate(result);
      }catch(err){msg.textContent=err.message||'Accesso non riuscito.';}
      finally{btn.disabled=false;btn.textContent='Accedi';}
    });
  }
  function addStyles(){
    if(document.getElementById('gvn-auth-style'))return;
    const style=document.createElement('style');style.id='gvn-auth-style';
    style.textContent='#gvn-auth-gate{position:fixed;inset:0;z-index:99999;background:#edf5ed;display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#1a2e1a}#gvn-auth-gate .gvn-auth-card{width:min(100%,390px);background:#fff;border-radius:20px;padding:28px;box-shadow:0 12px 40px rgba(30,80,30,.18)}#gvn-auth-gate .gvn-auth-mark{text-align:center;font-size:38px}#gvn-auth-gate h1{text-align:center;font-size:23px;margin:8px 0 4px;color:#1b5e20}#gvn-auth-gate .gvn-auth-sub{text-align:center;color:#617461;margin:0 0 24px;font-size:13px}#gvn-auth-gate label{display:block;font-size:13px;font-weight:600;margin:12px 0 5px}#gvn-auth-gate input{width:100%;padding:12px;border:1px solid #c8ddc8;border-radius:10px;font-size:16px;background:#fff;color:#1a2e1a}#gvn-auth-gate button{width:100%;border:0;border-radius:10px;padding:13px;margin-top:18px;background:#2e7d32;color:#fff;font-size:15px;font-weight:700;cursor:pointer}#gvn-auth-gate button:disabled{opacity:.6}#gvn-auth-message{min-height:20px;color:#b71c1c;font-size:12px;margin:12px 0 0}#gvn-auth-gate small{display:block;text-align:center;color:#758575;margin-top:8px}#gvn-logout{position:fixed;right:12px;bottom:12px;z-index:9000;border:1px solid #c8ddc8;background:#fff;color:#1b5e20;border-radius:22px;padding:9px 13px;font-size:12px;font-weight:700;box-shadow:0 2px 10px rgba(0,0,0,.12);cursor:pointer}';
    document.head.appendChild(style);
  }
  async function activate(result,role){
    const wanted=role||window.GVNAuth?.requiredRole||null;
    if(wanted&&result.profile.role!==wanted){
      saveSession(null);user=null;profile=null;
      throw new Error('Questo account non ha i permessi richiesti.');
    }
    if(typeof window.GVNAuth.onReady==='function')await window.GVNAuth.onReady(result);
    const gate=document.getElementById('gvn-auth-gate');if(gate)gate.remove();
    let logout=document.getElementById('gvn-logout');
    if(!logout){logout=document.createElement('button');logout.id='gvn-logout';logout.type='button';logout.textContent='Esci · '+(result.profile.full_name||result.user.email||'Account');logout.addEventListener('click',signOut);document.body.appendChild(logout);}
    else logout.textContent='Esci · '+(result.profile.full_name||result.user.email||'Account');
  }
  async function init(options={}){
    addStyles();ensureGate();
    window.GVNAuth.requiredRole=options.role||null;
    window.GVNAuth.onReady=options.onReady||null;
    session=readSession();
    try{
      if(session?.refresh_token){
        const expiry=Number(session.expires_at||0);
        if(expiry&&expiry*1000<Date.now()+60000)await refresh();
        const result=await finishSession();await activate(result,options.role);
      }
    }catch(err){
      saveSession(null);user=null;profile=null;
      const msg=document.getElementById('gvn-auth-message');if(msg)msg.textContent=err.message||'Sessione non valida. Accedi di nuovo.';
    }
  }
  function api(path,options){return request(path,options);}
  async function loadData(){
    const [ints,nl,sched]=await Promise.all([
      request('/rest/v1/interventions?select=id,user_id,work_date,shift,area_id,completed,hours,notes,record_origin&order=work_date.desc'),
      request('/rest/v1/non_work_records?select=id,user_id,work_date,shift,reason,note,record_origin&order=work_date.desc'),
      request('/rest/v1/schedules?select=id,work_date,shift,area_id,assigned_user_id,notes&order=work_date.desc')
    ]);
    return {
      ints:(ints||[]).map(x=>({id:x.id,user_id:x.user_id,data:x.work_date,turno:x.shift,areaId:x.area_id,terminata:x.completed,ore:Number(x.hours||0),note:x.notes||'',record_origin:x.record_origin})),
      nonlavoro:(nl||[]).map(x=>({id:x.id,user_id:x.user_id,data:x.work_date,turno:x.shift,motivo:x.reason,nota:x.note||'',record_origin:x.record_origin})),
      sched:(sched||[]).map(x=>({id:x.id,data:x.work_date,turno:x.shift,areaId:x.area_id,assigned_user_id:x.assigned_user_id,nota:x.notes||''})),
      shift:null
    };
  }
  function syncCollections(ints,nl){
    if(!session?.access_token||!user?.id)return Promise.resolve();
    syncing=syncing.then(async()=>{
      if(ints?.length){
        const rows=ints.map(x=>({id:String(x.id),user_id:x.user_id||user.id,work_date:x.data,shift:x.turno,area_id:Number(x.areaId),completed:!!x.terminata,hours:Number(x.ore||0),notes:x.note||x.notes||'',record_origin:x.record_origin==='legacy_unverified'?'legacy_unverified':'app'}));
        await request('/rest/v1/interventions?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
      }
      if(nl?.length){
        const rows=nl.map(x=>({id:String(x.id),user_id:x.user_id||user.id,work_date:x.data,shift:x.turno,reason:x.motivo==='malattia'?'altro':(x.motivo||'altro'),note:x.nota||x.note||'',record_origin:x.record_origin==='legacy_unverified'?'legacy_unverified':'app'}));
        await request('/rest/v1/non_work_records?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});
      }
      // Rimuove solo le assenze dell'utente corrente eliminate nell'app; i record degli altri restano intatti.
      const ownIds=(nl||[]).filter(x=>!x.user_id||x.user_id===user.id).map(x=>String(x.id));
      const keep=ownIds.length?'&id=not.in.('+ownIds.map(encodeURIComponent).join(',')+')':'';
      await request('/rest/v1/non_work_records?user_id=eq.'+encodeURIComponent(user.id)+keep,{method:'DELETE',headers:{Prefer:'return=minimal'}});
    });
    return syncing;
  }
  window.GVNAuth={
    init,api,loadData,signOut,
    syncCollections:(ints,nl)=>syncCollections(ints,nl),
    get user(){return user;},get profile(){return profile;},
    requiredRole:null,onReady:null
  };
})();