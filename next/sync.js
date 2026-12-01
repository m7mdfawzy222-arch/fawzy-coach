import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithCredential,signInAnonymously,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,getDoc,getDocs,setDoc,collection,onSnapshot,runTransaction,writeBatch,deleteDoc,Timestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
// Web config is public by design. Security comes from Firestore rules + per-device binding.
const app=initializeApp({apiKey:'AIzaSyAtzo3L6UAc53o9TUdL1ZsGMd2ypxh7n4Q',authDomain:'fawzy-coach.firebaseapp.com',projectId:'fawzy-coach',appId:'1:576684488871:web:7c357aa25d4835a9dc8382'});
const auth=getAuth(app), db=getFirestore(app);
// App Check is off until a reCAPTCHA v3 site key is put here (step 7). Leaving it empty
// changes nothing; with a key it starts sending attestation tokens before enforcement is turned on.
// reCAPTCHA v3 site key for this domain already exists; the App Check provider could not be
// registered in the Firebase console, so keep this empty (hook stays inert) until it can be.
const APPCHECK_KEY='';
if(APPCHECK_KEY){import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js').then(m=>{try{m.initializeAppCheck(app,{provider:new m.ReCaptchaV3Provider(APPCHECK_KEY),isTokenAutoRefreshEnabled:true})}catch(e){console.warn('appcheck',e)}}).catch(()=>{})}
const COACH='m7md.fawzy222@gmail.com';
const clean=o=>JSON.parse(JSON.stringify(o));
const skey=s=>(s&&s.d)+'|'+(s&&s.day)+'|'+((s&&Array.isArray(s.sets))?s.sets.map(t=>(t&&t.ex)+''+(t&&t.i)).join(','):'');
function union(a,b,k){const m=new Map();(Array.isArray(a)?a:[]).concat(Array.isArray(b)?b:[]).forEach(x=>{if(!x||typeof x!=='object')return;const q=k(x);if(!m.has(q))m.set(q,x)});return [...m.values()]}
const U={weights:(a,b)=>union(a,b,x=>x.t?'t'+x.t:x.d+'|'+x.w),sessions:(a,b)=>union(a,b,skey),foods:(a,b)=>{const m=new Map();(Array.isArray(a)?a:[]).concat(Array.isArray(b)?b:[]).forEach(x=>{if(!x||typeof x!=='object'||x.id==null)return;const q=m.get(x.id);if(!q)m.set(x.id,{...x});else if(x.del)q.del=true});return [...m.values()]}};
function randCode(){const a=new Uint8Array(24);crypto.getRandomValues(a);return [...a].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('')}
const ready=()=>new Promise(r=>{const u=onAuthStateChanged(auth,x=>{u();r(x)})});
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
      const g=await GA.signIn();
      const idToken=g&&(g.authentication&&g.authentication.idToken);
      if(!idToken)throw new Error('no-google-token');
      r=await signInWithCredential(auth,GoogleAuthProvider.credential(idToken));
    }else{
      r=await signInWithPopup(auth,new GoogleAuthProvider());
    }
    if(!S.isCoach(r.user)){await signOut(auth);throw new Error('not-coach')}
    return r.user},
  async signOut(){await signOut(auth)},
  // Coach: write plan fields and union logs in one transaction.
  async coachPush(c,prog){
    const ref=doc(db,'clients',c.id);
    return runTransaction(db,async t=>{
      const s=await t.get(ref);const d=s.exists()?s.data():{weights:[],sessions:[],foods:[]};
      const out={name:c.name,kcal:c.kcal??null,protein:c.protein??null,carb:c.carb??null,fat:c.fat??null,prog:clean(prog||c.prog||{}),meals:clean(c.meals||[]),updated:Date.now()};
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
    return runTransaction(db,async t=>{
      const s=await t.get(ref);const d=s.data();const out={};
      for(const k of ['weights','sessions','foods'])out[k]=clean(U[k](d[k],me[k]));
      out.updated=Date.now();t.update(ref,out);return {...d,...out};
    });
  },
  merge(into,from){for(const k of ['weights','sessions','foods'])into[k]=U[k](into[k],from[k]);return into}
};
window.SYNC=S;window.dispatchEvent(new Event('sync-ready'));
