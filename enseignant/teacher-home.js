(()=>{'use strict';
const $=id=>document.getElementById(id),config=window.HYDRO_OFFICIAL_CONFIG||{},status=(s)=>{$('teacherStatus').textContent=s;};
const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);const nonce=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
let accessCode='',token=null,bridge=null,origin='',busy=false,authenticated=false,watchdog=null;
function trusted(o){try{const u=new URL(o);return u.protocol==='https:'&&(u.hostname==='script.google.com'||u.hostname==='script.googleusercontent.com'||u.hostname.endsWith('.googleusercontent.com')&&u.hostname.includes('script'));}catch(e){return false;}}
function reset(message){clearTimeout(watchdog);token=null;accessCode='';bridge=null;origin='';busy=false;authenticated=false;$('teacherFrame').hidden=true;$('teacherFrame').removeAttribute('src');$('teacherLogin').hidden=false;$('teacherBar').hidden=true;status(message);}
function login(r){
 if(busy||authenticated)return;if(!r||typeof r.credential!=='string'){status('Connexion Google non confirmée.');return;}
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(config.appsScriptUrl||'')){status('Plateforme non activée.');return;}
 accessCode=$('teacherCode').value.trim();$('teacherCode').value='';if(!/^[A-Fa-f0-9]{32}$/.test(accessCode.replace(/\s/g,''))){accessCode='';status('Saisissez le code confidentiel de 32 caractères fourni par l’hébergeur, puis choisissez votre compte Google.');return;}busy=true;token=r.credential;status('Vérification de votre compte Google…');
 const url=new URL(config.appsScriptUrl);url.searchParams.set('bridge',nonce);url.searchParams.set('course',config.courseSlug);url.searchParams.set('mode','teacher');
 $('teacherFrame').src=url.href;watchdog=setTimeout(()=>reset('Délai dépassé. Réessayez.'),120000);
}
window.addEventListener('message',e=>{
 if(!trusted(e.origin)||!e.data||e.data.nonce!==nonce)return;const d=e.data;
 if(d.kind==='hydro-frame-ready'&&busy&&token&&!bridge){bridge=e.source;origin=e.origin;bridge.postMessage({kind:'hydro-auth-token',nonce,token,code:accessCode},origin);accessCode='';token=null;return;}
 if(!bridge||e.source!==bridge)return;
 if(d.kind==='hydro-auth-result'){
  if(!busy)return;clearTimeout(watchdog);token=null;busy=false;
  if(d.ok!==true||d.role!=='teacher'){reset('Accès refusé : '+String(d.message||'compte non autorisé').slice(0,200));return;}
  authenticated=true;$('teacherLogin').hidden=true;$('teacherBar').hidden=false;$('teacherFrame').hidden=false;window.scrollTo(0,0);
 }else if(authenticated&&d.kind==='hydro-frame-height'){const h=Number(d.height);if(Number.isFinite(h)&&h>0)$('teacherFrame').style.height=Math.max(580,Math.min(18000,Math.ceil(h)+24))+'px';}
 else if(d.kind==='hydro-signout-done')location.reload();
});
$('teacherLogout').onclick=()=>{if(bridge&&authenticated)bridge.postMessage({kind:'hydro-signout',nonce},origin);setTimeout(()=>location.reload(),1500);};
window.addEventListener('load',()=>{if(!window.google?.accounts?.id){status('Google indisponible. Actualisez la page.');return;}if(!config.googleClientId){status('Plateforme non activée.');return;}
 google.accounts.id.initialize({client_id:config.googleClientId,callback:login,auto_select:false,ux_mode:'popup'});
 google.accounts.id.renderButton($('teacherGoogle'),{type:'standard',theme:'outline',size:'large',text:'signin_with'});status('Sélectionnez le compte Google attribué à votre cours.');
});
})();