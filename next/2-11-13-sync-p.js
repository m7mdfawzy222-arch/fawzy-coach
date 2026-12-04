import {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,signInAnonymously,signInWithEmailAndPassword,createUserWithEmailAndPassword,updateProfile,onAuthStateChanged,signOut,initializeAuth,indexedDBLocalPersistence,browserLocalPersistence} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,getDocFromServer,getDocs,setDoc,updateDoc,collection,onSnapshot,runTransaction,writeBatch,deleteDoc,Timestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
// Web config is public by design. Security comes from Firestore rules + per-device binding.
const app=initializeApp({apiKey:'AIzaSyAtzo3L6UAc53o9TUdL1ZsGMd2ypxh7n4Q',authDomain:'fawzy-coach.firebaseapp.com',projectId:'fawzy-coach',appId:'1:576684488871:web:7c357aa25d4835a9dc8382'});
const NATIVE=(typeof window!=='undefined')&&!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
// In the Android WebView use explicit local persistence (no popup/redirect iframe), so the sign-in survives app restarts.
let auth;try{auth=NATIVE?initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]}):getAuth(app)}catch(e){auth=getAuth(app)}
const db=getFirestore(app);
const GFLAG='fc_coach_google';
const flagGet=()=>{try{return localStorage.getItem(GFLAG)==='1'}catch(e){return false}};
const flagSet=v=>{try{v?localStorage.setItem(GFLAG,'1'):localStorage.removeItem(GFLAG)}catch(e){}};
let restoreP=null;
// Silent re-login for the coach on the phone: if Firebase lost its session, ask the native Google plugin
// for a fresh token of the last signed-in account (no picker). Only runs if this device signed in as coach before.
function silentRestore(){
  if(restoreP)return restoreP;
  restoreP=(async()=>{try{
    if(!NATIVE||!flagGet())return null;
    const GA=window.Capacitor.Plugins&&window.Capacitor.Plugins.GoogleAuth;if(!GA)return null;
    try{await GA.initialize({clientId:'576684488871-quufva8tcmi2ovel06a901s2m0du46f1.apps.googleusercontent.com',scopes:['profile','email'],grantOfflineAccess:false})}catch(e){}
    const g=await GA.refresh();const idToken=g&&(g.idToken||(g.authentication&&g.authentication.idToken));if(!idToken)return null;
    const r=await signInWithCredential(auth,GoogleAuthProvider.credential(idToken));
    if(!(r.user&&r.user.email===COACH)){await signOut(auth);return null}
    return r.user}catch(e){return null}finally{setTimeout(()=>{restoreP=null},60000)}})();
  return restoreP}
// App Check is off until a reCAPTCHA v3 site key is put here (step 7). Leaving it empty
// changes nothing; with a key it starts sending attestation tokens before enforcement is turned on.
// reCAPTCHA v3 site key for this domain already exists; the App Check provider could not be
// registered in the Firebase console, so keep this empty (hook stays inert) until it can be.
const APPCHECK_KEY='';
if(APPCHECK_KEY){import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js').then(m=>{try{m.initializeAppCheck(app,{provider:new m.ReCaptchaV3Provider(APPCHECK_KEY),isTokenAutoRefreshEnabled:true})}catch(e){console.warn('appcheck',e)}}).catch(()=>{})}
const COACH='m7md.fawzy222@gmail.com';
const clean=o=>JSON.parse(JSON.stringify(o));
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36)};
const skey=s=>(s&&s.d)+'|'+(s&&s.day)+'|'+((s&&Array.isArray(s.sets))?s.sets.map(t=>(t&&t.ex)+''+(t&&t.i)).join(','):'')+(s&&s.t?'#'+s.t:'');
function union(a,b,k){const m=new Map();(Array.isArray(a)?a:[]).concat(Array.isArray(b)?b:[]).forEach(x=>{if(!x||typeof x!=='object')return;const q=k(x);if(!m.has(q))m.set(q,x)});return [...m.values()]}
// Food entries are a versioned log: an edit or delete appends a new version of the same id, the
// latest version wins on read, and a delete is sticky. Rules enforce that old entries never change.
const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((r,x)=>(r[x]=v[x],r),{}):v);
function resolveFoods(arr){const m=new Map();(Array.isArray(arr)?arr:[]).forEach(x=>{if(!x||typeof x!=='object'||x.id==null)return;const q=m.get(x.id);m.set(x.id,(q&&q.del&&!x.del)?{...x,del:true}:{...x})});return m}
const U={weights:(a,b)=>union(a,b,x=>x.t?'t'+x.t:x.d+'|'+x.w),sessions:(a,b)=>union(a,b,skey),foods:(a,b)=>{const m=resolveFoods(a);resolveFoods(b).forEach((x,id)=>{const q=m.get(id);if(!q)m.set(id,x);else if(x.del&&!q.del)q.del=true});return [...m.values()]}};
// Rebuild the array to send: the server's array stays an exact prefix, new or changed entries are appended.
function appendNew(server,local,keyf){const out=Array.isArray(server)?server.slice():[];const have=new Set();out.forEach(x=>{if(x&&typeof x==='object')have.add(keyf(x))});(Array.isArray(local)?local:[]).forEach(x=>{if(!x||typeof x!=='object')return;const q=keyf(x);if(!have.has(q)){have.add(q);out.push(x)}});return out}
function appendFoods(server,local){const out=Array.isArray(server)?server.slice():[];const res=resolveFoods(server);(Array.isArray(local)?local:[]).forEach(x=>{if(!x||typeof x!=='object'||x.id==null)return;const q=res.get(x.id);if(!q){out.push(x);res.set(x.id,x)}else if(stable(q)!==stable(x)&&!(q.del&&!x.del)){out.push(x);res.set(x.id,x)}});return out}
function randCode(){const a=new Uint8Array(24);crypto.getRandomValues(a);return [...a].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('')}
const ready=()=>new Promise(r=>{const u=onAuthStateChanged(auth,async x=>{u();if(x||!NATIVE||!flagGet()){r(x);return}r(await silentRestore())})});

// ---- Coach backup (private, coach-only path coach/*) ----
const LOGS=['weights','sessions','foods','measures'];
const RUNTIME=['cloud','cloudAt','_sig','lastSync'];
const scalarOf=c=>{const o={};Object.keys(c||{}).forEach(k=>{if(!LOGS.includes(k)&&!RUNTIME.includes(k)&&k!=='mod')o[k]=c[k]});return o};
const mkey=x=>stable(x);
function mergeClientRec(l,r){
  const rNewer=(r.mod||0)>(l.mod||0);
  if(rNewer){const sc=scalarOf(r);Object.keys(sc).forEach(k=>{l[k]=sc[k]});l.mod=r.mod}
  else{const sc=scalarOf(r);Object.keys(sc).forEach(k=>{if(l[k]===undefined)l[k]=sc[k]})}
  l.weights=union(l.weights,r.weights,x=>x.t?'t'+x.t:x.d+'|'+x.w);
  l.sessions=union(l.sessions,r.sessions,skey);
  l.foods=U.foods(l.foods,r.foods);
  l.measures=union(l.measures,r.measures,mkey);
  if(r.lastSync&&(!l.lastSync||r.lastSync>l.lastSync))l.lastSync=r.lastSync;
  return l}
// Merge a remote backup into the local coach object. Never removes local data.
function mergeCoach(coach,remote){
  const st={addedClients:0,mergedClients:0,addedPrograms:0};
  const gone=new Set([...(coach.gone||[]),...((remote&&remote.gone)||[])]);coach.gone=[...gone];
  (remote.clients||[]).forEach(r=>{if(!r||r.id==null)return;const l=(coach.clients||[]).find(x=>x.id===r.id);
    if(l){mergeClientRec(l,r);st.mergedClients++}
    else if(!gone.has(r.id)){coach.clients.push(Object.assign({weights:[],sessions:[],foods:[],measures:[]},r));st.addedClients++}});
  (remote.programs||[]).forEach(p=>{if(!p||p.id==null)return;const i=(coach.programs||[]).findIndex(x=>x.id===p.id);
    if(i<0){if(!gone.has(p.id)){coach.programs.push(p);st.addedPrograms++}}
    else if((p.mod||0)>(coach.programs[i].mod||0))coach.programs[i]=p});
  return st}
const S={
  auth,db,
  async user(){return await ready()},
  isCoach(u){return !!u&&u.email===COACH&&u.emailVerified&&(!u.providerData||!u.providerData.length||u.providerData.some(p=>p.providerId==='google.com'))},
  // In the Android app the Google popup is closed by the WebView, so use native Google Sign-In
  // (Capacitor plugin) and exchange its id token for a Firebase credential. Web keeps the popup.
  async coachSignIn(){
    const nat=(typeof window!=='undefined')&&window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform();
    let r;
    if(nat&&window.Capacitor.Plugins&&window.Capacitor.Plugins.GoogleAuth){
      const GA=window.Capacitor.Plugins.GoogleAuth;
      try{await GA.initialize({clientId:'576684488871-quufva8tcmi2ovel06a901s2m0du46f1.apps.googleusercontent.com',scopes:['profile','email'],grantOfflineAccess:false})}catch(e){console.warn('ga-init',e)}
      try{await GA.signOut()}catch(e){}  // forget the cached native account so Google always shows the account picker
      const g=await GA.signIn();
      const idToken=g&&(g.authentication&&g.authentication.idToken);
      if(!idToken)throw new Error('no-google-token');
      r=await signInWithCredential(auth,GoogleAuthProvider.credential(idToken));
    }else{
      r=await signInWithPopup(auth,new GoogleAuthProvider());
    }
    if(!S.isCoach(r.user)){await signOut(auth);throw new Error('not-coach')}
    flagSet(true);return r.user},
  async signOut(){flagSet(false);await signOut(auth)},
  // Coach: write plan fields and union logs in one transaction.
  async coachPush(c,prog){
    const ref=doc(db,'clients',c.id);
    return runTransaction(db,async t=>{
      const s=await t.get(ref);const d=s.exists()?s.data():{weights:[],sessions:[],foods:[]};
      const pos=v=>(+v>0?+v:null);const out={name:c.name,kcal:pos(c.kcal),protein:pos(c.protein),carb:pos(c.carb),fat:pos(c.fat),prog:clean(prog||c.prog||{}),meals:clean(c.meals||[]),updated:Date.now(),rests:clean(d.rests||[]),photos:clean(d.photos||[]),photoMeta:clean(d.photoMeta||[]),photoUnlock:(c.photoUnlock||d.photoUnlock||0)};
      for(const k of ['weights','sessions','foods'])out[k]=clean(U[k](d[k],c[k]));
      t.set(ref,out);return out;
    });
  },
  // Coach: live listener; calls cb(id,data) for each remote change.
  watch(ids,cb){return ids.map(id=>onSnapshot(doc(db,'clients',id),s=>{if(s.exists())cb(id,s.data())},e=>cb(id,null,e)))},
  async makeInvite(cid,days=7){
    const code=randCode();
    await setDoc(doc(db,'invites',code),{clientId:cid,used:false,exp:Timestamp.fromMillis(Date.now()+days*864e5),created:Date.now()});
    return code;
  },
  async revoke(cid){const m=await getDocs(collection(db,'clients',cid,'members'));await Promise.all(m.docs.map(d=>deleteDoc(d.ref)));return m.size},
  // Client: claim an invite (anonymous identity), atomic with marking it used.
  async claim(code){
    let u=await ready();if(!u)u=(await signInAnonymously(auth)).user;
    const inv=doc(db,'invites',code);const is=await getDoc(inv);
    if(!is.exists())throw new Error('invite-missing');
    const cid=is.data().clientId;
    // idempotent: if this device was already bound (commit landed but the reply was lost), skip the batch
    let bound=false;try{bound=(await getDoc(doc(db,'clients',cid,'members',u.uid))).exists()}catch(e){}
    if(!bound){
    const b=writeBatch(db);
    b.set(doc(db,'clients',cid,'members',u.uid),{code});
    b.update(inv,{used:true,usedBy:u.uid});
    await b.commit();}
    const cs=await getDoc(doc(db,'clients',cid));
    return {id:cid,...cs.data()};
  },
  async clientPull(cid){const u=await ready();if(!u)throw new Error('no-auth');const s=await getDoc(doc(db,'clients',cid));return s.exists()?s.data():null},
  // Client: union own logs into the doc (only log fields + updated are changed).
  async clientPush(me){
    const u=await ready();if(!u)throw new Error('no-auth');
    const ref=doc(db,'clients',me.id);
    const run=extra=>runTransaction(db,async t=>{
      const s=await t.get(ref);const d=s.data();const out={};
      out.weights=clean(appendNew(d.weights,me.weights,x=>x.t?'t'+x.t:x.d+'|'+x.w));out.sessions=clean(appendNew(d.sessions,me.sessions,skey));out.foods=clean(appendFoods(d.foods,me.foods));
      if(extra){out.rests=clean([...new Set([...(d.rests||[]),...(me.rests||[])])].sort());
        const m=new Map();[...(d.photoMeta||[]),...(me.photoMeta||[])].forEach(x=>{if(x&&x.id!=null)m.set(x.id,{id:x.id,d:x.d,angle:x.angle,...(x.s?{s:x.s}:{}),...(x.t?{t:x.t}:{})})});out.photoMeta=clean([...m.values()])}
      if(new TextEncoder().encode(JSON.stringify({...d,...out})).length>1040000)throw new Error('client-doc-full');
      out.updated=Date.now();t.update(ref,out);return {...d,...out};
    });
    // Rules only let a client touch weights/sessions/foods/updated. Try the extra fields (rests, photo list) and fall back to logs only, so logs always sync.
    if(S.extraOK!==false){try{const r=await run(true);S.extraOK=true;return r}catch(e){if(String(e&&e.code||e).indexOf('permission')<0)throw e;S.extraOK=false}}
    return run(false);
  },
  merge(into,from,preferFrom){for(const k of ['weights','sessions','foods'])into[k]=preferFrom?U[k](from[k],into[k]):U[k](into[k],from[k]);
    into.rests=[...new Set([...(into.rests||[]),...(from.rests||[])])].sort();
    {const m=new Map();[...(into.photoMeta||[]),...(from.photoMeta||[])].forEach(x=>{if(x&&x.id!=null)m.set(x.id,{id:x.id,d:x.d,angle:x.angle,...(x.s?{s:x.s}:{}),...(x.t?{t:x.t}:{})})});into.photoMeta=[...m.values()]}
    return into},
  async clientPullFull(cid){const s=await getDoc(doc(db,'clients',cid));return s.exists()?s.data():null},
  async clientPullCoach(cid){const s=await getDoc(doc(db,'clients',cid));const d=s.data()||{};return {meals:d.meals||[]}},
  mergeCoach,
  async coachBackupPull(){const ss=await getDocs(collection(db,'coach'));const r={clients:[],programs:[],gone:[]};
    ss.forEach(d=>{const x=d.data();try{if(d.id.startsWith('c_'))r.clients.push(JSON.parse(x.json));else if(d.id.startsWith('p_'))r.programs.push(JSON.parse(x.json));else if(d.id==='meta')r.gone=x.gone||[]}catch(e){}});return r},
  // Upload only what changed since the last upload from this device (sigs kept by the caller).
  async coachBackupPush(coach,sigs){const u=await ready();const n={up:0,skipped:0,tooBig:[]};const sg=sigs||{};
    const put=async(id,obj,extra)=>{const json=JSON.stringify(obj);const s=json.length+':'+hash(json);if(sg[id]===s){n.skipped++;return}
      if(new TextEncoder().encode(json).length>1000000){n.tooBig.push(id);return}
      try{await setDoc(doc(db,'coach',id),{json,updated:Date.now(),...(extra||{})})}
      catch(e){if(e&&e.code==='invalid-argument'){n.tooBig.push(id);return}throw e}
      sg[id]=s;n.up++};
    for(const c of coach.clients||[]){const o={...c};RUNTIME.forEach(k=>{if(k!=='lastSync')delete o[k]});await put('c_'+c.id,o,{mod:c.mod||0})}
    for(const p of coach.programs||[])await put('p_'+p.id,p,{mod:p.mod||0});
    await put('meta',{gone:coach.gone||[]},{gone:coach.gone||[]});
    return {n,sigs:sg}},
  // Client: latest progress photo per angle lives in the client doc (private, same path as all client data). History stays on devices.
  async photoPush(cid,ph){if(typeof labAuth!=='undefined'&&labAuth&&labAuth.currentUser)throw new Error('lab-no-photos');const u=await ready();if(!u)throw new Error('no-auth');
    // one doc per set and angle: clients/{cid}/photos/{setDate_angle}; only the bound device writes it, only the coach reads it.
    // Old sets are never overwritten. Falls back to the legacy {angle} doc for photos taken before 2.28.
    const pid=(ph.s&&/^\d{4}-\d{2}-\d{2}$/.test(ph.s))?ph.s+'_'+ph.angle:ph.angle;
    const body={d:ph.d,angle:ph.angle,img:ph.img};if(pid!==ph.angle)body.s=ph.s;
    try{await setDoc(doc(db,'clients',cid,'photos',pid),body)}
    catch(e){if(pid!==ph.angle&&e&&e.code==='permission-denied'){const lg=await getDoc(doc(db,'clients',cid,'photos',ph.angle));if(!lg.exists())await setDoc(doc(db,'clients',cid,'photos',ph.angle),{d:ph.d,angle:ph.angle,img:ph.img})}else throw e}
    return 1},
  // Coach: fetch one photo on demand (matches the meta entry by date).
  async photoFetch(cid,angle,d,id,sd){
    if(sd&&/^\d{4}-\d{2}-\d{2}$/.test(sd)){const n=await getDoc(doc(db,'clients',cid,'photos',sd+'_'+angle));if(n.exists()){const y=n.data();if(y.d===d)return {id,d:y.d,angle:y.angle,img:y.img}}}
    const s=await getDoc(doc(db,'clients',cid,'photos',angle));if(!s.exists())return null;const x=s.data();if(x.d!==d)return null;return {id,d:x.d,angle:x.angle,img:x.img}},
  async memberCount(cid){const m=await getDocs(collection(db,'clients',cid,'members'));return m.size}
};

// ---- TEST BUILD ONLY: client username/password login, backed by the separate LAB project ----
// The live project (fawzy-coach) and its rules are not touched by this path. Nothing here creates
// accounts: the coach makes a client login from the coach screen (coach-only, lab project only). The coach's lab password is typed each time, used once, never stored or logged.
const LABCFG={apiKey:'AIzaSyCFIY8XD0U-rptOYPw_EouhplUuhRYRPng',authDomain:'fawzy-coach-lab.firebaseapp.com',projectId:'fawzy-coach-lab',storageBucket:'fawzy-coach-lab.firebasestorage.app',messagingSenderId:'518039967931',appId:'1:518039967931:web:622775fe90edd81bdb719e'};
const LABDOMAIN='clients.fawzycoach.app';
let labApp=null,labAuth=null,labDb=null;
try{labApp=initializeApp(LABCFG,'lab');labAuth=getAuth(labApp);labDb=getFirestore(labApp)}catch(e){}
const labEmail=u=>String(u||'').trim().toLowerCase()+'@'+LABDOMAIN;
const labUserOk=u=>/^[a-z0-9][a-z0-9._-]{2,29}$/.test(String(u||''));
S.lab={
  ok(){return !!labDb},
  // No password is ever stored, logged or returned. The caller clears its own input.
  async signIn(username,password){
    if(!labDb)throw new Error('lab-off');
    const un=String(username||'').trim().toLowerCase();
    if(!labUserOk(un))throw new Error('bad-username');
    if(String(password||'').length<10)throw new Error('weak-password');
    const r=await signInWithEmailAndPassword(labAuth,labEmail(un),String(password));
    const cid=(r.user&&r.user.displayName)||'';
    if(!cid)throw new Error('not-linked');
    const s=await getDocFromServer(doc(labDb,'clients',cid));
    if(!s.exists())throw new Error('no-data');
    return {id:cid,...s.data()};
  },
  async signOut(){try{await signOut(labAuth)}catch(e){}},
  async push(me){
    const u=labAuth&&labAuth.currentUser;if(!u)throw new Error('no-auth');
    const ref=doc(labDb,'clients',me.id);
    return runTransaction(labDb,async t=>{
      const s=await t.get(ref);const d=s.data()||{};const out={};
      out.weights=clean(appendNew(d.weights,me.weights,x=>x.t?'t'+x.t:x.d+'|'+x.w));
      out.sessions=clean(appendNew(d.sessions,me.sessions,skey));
      out.foods=clean(appendFoods(d.foods,me.foods));
      out.updated=Date.now();t.update(ref,out);return {...d,...out};
    });
  }
};

// ---- coach side: create / reset / revoke a client username+password (LAB project only) ----
const LABCOACH='coach@lab.fawzycoach.app';
const labRand=()=>{const a='abcdefghjkmnpqrstuvwxyz23456789';const r=crypto.getRandomValues(new Uint8Array(16));let s='';for(let i=0;i<16;i++)s+=a[r[i]%a.length];return s};
const labGen=()=>{const a='abcdefghjkmnpqrstuvwxyz23456789';const r=crypto.getRandomValues(new Uint8Array(12));let s='';for(let i=0;i<12;i++)s+=a[r[i]%a.length];return s};
const labCid=id=>'lab-'+String(id||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,40);
async function labCoachSession(coachPw){
  if(!labApp)throw new Error('lab-off');
  if(!coachPw)throw new Error('coach-pw-missing');
  const name='labcoach'+Date.now();const a=initializeApp(LABCFG,name);const au=getAuth(a);const d=getFirestore(a);
  try{await signInWithEmailAndPassword(au,LABCOACH,String(coachPw))}catch(e){try{await deleteApp(a)}catch(x){};throw e}
  return {a,au,d,async end(){try{await signOut(au)}catch(e){}try{await deleteApp(a)}catch(e){}}};
}
async function labWriteClient(cs,cid,data){
  const d=data||{};
  const body=clean({name:d.name,kcal:d.kcal??null,protein:d.protein??null,carb:d.carb??null,fat:d.fat??null,prog:d.prog||null,meals:d.meals||[],updated:Date.now()});
  const ref=doc(cs.d,'clients',cid);const ex=await getDoc(ref);
  if(ex.exists())await updateDoc(ref,body);else await setDoc(ref,{...body,weights:[],sessions:[],foods:[]});
  return ex.exists();
}
async function labMakeLogin(cs,cid,uname,pass){
  const email=labEmail(uname);
  const a=initializeApp(LABCFG,'labsec'+Date.now());const au=getAuth(a);
  try{
    const cred=await createUserWithEmailAndPassword(au,email,pass);
    await updateProfile(cred.user,{displayName:cid});
    const code=labRand();const inv=doc(cs.d,'invites',code);
    await setDoc(inv,{clientId:cid,used:false,exp:Timestamp.fromMillis(Date.now()+864e5),created:Date.now()});
    const b=writeBatch(cs.d);
    b.set(doc(cs.d,'clients',cid,'members',cred.user.uid),{code});
    b.update(inv,{used:true,usedBy:cred.user.uid});
    await b.commit();
    return cred.user.uid;
  }finally{try{await signOut(au)}catch(e){}try{await deleteApp(a)}catch(e){}}
}
S.labCoach={
  genPassword:labGen,
  userOk:labUserOk,
  // c: the coach's local client. Copies name, targets, program and meals into the LAB project (never logs/photos).
  // Returns {username, cid}. The password is only used for the two auth calls and is never stored or logged.
  async create(coachPw,c,uname,pass,data){
    const un=String(uname||'').trim().toLowerCase();
    if(!labUserOk(un))throw new Error('bad-username');
    if(String(pass||'').length<10)throw new Error('weak-password');
    const cs=await labCoachSession(coachPw);
    try{
      const cid=labCid(c.id);if(cid.length<5)throw new Error('bad-client');
      const ex=await labWriteClient(cs,cid,data);
      if(ex){const m=await getDocs(collection(cs.d,'clients',cid,'members'));if(m.size)throw new Error('already-has-login')}
      await labMakeLogin(cs,cid,un,String(pass));
      return {username:un,cid};
    }finally{await cs.end()}
  },
  // Reset: refresh the lab client doc, create the NEW login first, then delete every other member doc.
  // A failure before the new login is bound never leaves the client without a binding. Old auth users cannot be
  // deleted from a client SDK, so they stay in Auth, unbound (they read nothing). A new username is used if the old one exists.
  async reset(coachPw,c,uname,pass,data){
    const base=String(uname||'').trim().toLowerCase();
    if(!labUserOk(base))throw new Error('bad-username');
    if(String(pass||'').length<10)throw new Error('weak-password');
    const cs=await labCoachSession(coachPw);
    try{
      const cid=labCid(c.id);if(cid.length<5)throw new Error('bad-client');
      await labWriteClient(cs,cid,data);
      let last=null,uid=null,un=null;
      for(const suf of ['','2','3','4','5']){
        const u=(base+suf).slice(0,30);
        try{uid=await labMakeLogin(cs,cid,u,String(pass));un=u;last=null;break}
        catch(e){last=e;if(!/email-already-in-use/.test(String(e&&e.code||'')))break}
      }
      if(!uid)throw last||new Error('reset-failed');
      const m=await getDocs(collection(cs.d,'clients',cid,'members'));
      const old=m.docs.filter(x=>x.id!==uid);
      await Promise.all(old.map(x=>deleteDoc(x.ref)));
      return {username:un,cid,revoked:old.length};
    }finally{await cs.end()}
  },
  // Update: refresh name, targets, program and meals on an existing lab client. Never touches logs, photos or logins.
  async update(coachPw,c,data){
    const cs=await labCoachSession(coachPw);
    try{
      const cid=labCid(c.id);if(cid.length<5)throw new Error('bad-client');
      const ref=doc(cs.d,'clients',cid);const ex=await getDoc(ref);
      if(!ex.exists())throw new Error('no-lab-client');
      const d=data||{};
      await updateDoc(ref,clean({name:d.name,kcal:d.kcal??null,protein:d.protein??null,carb:d.carb??null,fat:d.fat??null,prog:d.prog||null,meals:d.meals||[],updated:Date.now()}));
      return {cid};
    }finally{await cs.end()}
  },
  async revoke(coachPw,c){
    const cs=await labCoachSession(coachPw);
    try{const cid=labCid(c.id);const m=await getDocs(collection(cs.d,'clients',cid,'members'));await Promise.all(m.docs.map(x=>deleteDoc(x.ref)));return m.size}
    finally{await cs.end()}
  }
};

window.SYNC=S;window.dispatchEvent(new Event('sync-ready'));
