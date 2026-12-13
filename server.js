const http=require('http');
const PORT=process.env.PORT||3000;
const KEY=process.env.GEMINI_API_KEY;
const MODEL=process.env.GEMINI_MODEL||'gemini-2.5-flash';
const hits=new Map();
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function page(hist,reply){
const bulles=hist.map(m=>'<div class="msg '+(m.r=='u'?'me':'ai')+'">'+esc(m.t)+'</div>').join('');
return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mayron__🇲🇫 IA</title><style>
*{box-sizing:border-box}body{margin:0;font-family:Arial;background:#050510;color:#fff;display:flex;flex-direction:column;height:100dvh}
body.clair{background:#eef4ff;color:#10142e}body.clair .ai{background:#fff;color:#10142e}
body.clair .bar,body.clair .quick,body.clair footer{background:#fff}body.clair input{background:#fff;color:#111}
header{position:relative;padding:14px;text-align:center;background:linear-gradient(180deg,#001a66,#3b0066)}
.logo{width:60px;height:60px;margin:auto;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;background:linear-gradient(145deg,#00cfff,#0057ff,#8a2cff);box-shadow:0 10px 25px rgba(0,207,255,.55)}
h1{margin:4px 0;font-size:23px;color:#fff;text-shadow:0 0 18px #00cfff}small{color:#cfe9ff}
#theme{position:absolute;top:12px;right:12px;padding:9px 12px}
.quick{display:flex;gap:8px;padding:10px;overflow-x:auto;background:#0a0a20}
.quick button{flex:0 0 auto;padding:9px 13px;color:#eaf7ff;background:linear-gradient(145deg,rgba(0,207,255,.25),rgba(138,44,255,.3));border:1px solid #00cfff}
body.clair .quick button{color:#123}
#chat{flex:1;overflow:auto;padding:14px;background:radial-gradient(circle at 20% 0,rgba(0,207,255,.25),transparent 45%),radial-gradient(circle at 90% 20%,rgba(138,44,255,.3),transparent 45%)}
.msg{max-width:85%;padding:12px 15px;border-radius:18px;margin:10px 0;line-height:1.45;white-space:pre-wrap}
.me{background:linear-gradient(145deg,#00a2ff,#8a2cff);color:#fff;margin-left:auto}
.ai{background:#1a1a35;border:1px solid #8a2cff}
.listen{margin-top:8px;padding:7px 12px;color:#bfefff;background:rgba(0,207,255,.15);border:1px solid #00cfff}
.bar{display:flex;gap:8px;padding:12px;background:#0a0a20}
input{flex:1;padding:13px;border-radius:24px;border:1px solid #445;background:#111;color:#fff;font-size:16px}
button{padding:0 17px;border:0;border-radius:24px;background:linear-gradient(145deg,#00e5ff,#8a2cff);color:#fff;font-weight:bold}
footer{text-align:center;padding:6px;font-size:12px;color:#9ab;background:#0a0a20}
</style></head><body>
<header><button id="theme" onclick="theme()">☀️</button><div class="logo">M</div>
<h1>Mayron__🇲🇫 IA</h1><small>L'intelligence du futur, à portée de main.</small></header>
<div class="quick">
<button onclick="rapide('Traduis en anglais : ')">🌍 Traduire</button>
<button onclick="rapide('Ecris une lettre pour : ')">✉️ Lettre</button>
<button onclick="rapide('Explique simplement : ')">💡 Expliquer</button>
<button onclick="rapide('Resume en 2 phrases : ')">📝 Résumer</button>
<button onclick="rapide('Ecris du code pour : ')">💻 Code</button></div>
<div id="chat"><div class="msg ai">Bonjour, je suis Mayron__🇲🇫 IA. Pose-moi ta question, ou appuie sur le micro 🎤</div>${bulles}
${reply?'<div class="msg ai">'+esc(reply)+'<br><button class="listen" onclick="lire()">🔊 Écouter</button></div>':''}</div>
<form class="bar" action="/chat" method="get">
<input type="hidden" name="h" value="${esc(JSON.stringify(hist))}">
<button type="button" onclick="parler()">🎤</button>
<input id="q" name="q" placeholder="Écris ta question..." autocomplete="off">
<button>Envoyer</button></form>
<footer>Créé par Mayron 🇲🇫</footer>
<script>
if(localStorage.getItem('theme')=='clair'){document.body.classList.add('clair');document.getElementById('theme').textContent='🌙';}
function theme(){var c=document.body.classList.toggle('clair');localStorage.setItem('theme',c?'clair':'sombre');document.getElementById('theme').textContent=c?'🌙':'☀️';}
function rapide(t){var q=document.getElementById('q');q.value=t;q.focus();}
function parler(){var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){alert('Micro non disponible, utilise Chrome.');return;}
var r=new SR();r.lang='fr-FR';document.getElementById('q').placeholder='Je t écoute... parle';
r.onresult=function(e){document.getElementById('q').value=e.results[0][0].transcript;};r.start();}
function lire(){var t=${JSON.stringify(reply||'')};if(!t)return;
var u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';speechSynthesis.cancel();speechSynthesis.speak(u);}
document.getElementById('chat').scrollTop=999999;
<\/script></body></html>`;}
async function gemini(hist,q){
const contents=hist.slice(-6).map(m=>({role:m.r=='u'?'user':'model',parts:[{text:m.t.slice(0,300)}]}));
contents.push({role:'user',parts:[{text:q.slice(0,500)}]});
const ctl=new AbortController();setTimeout(()=>ctl.abort(),25000);
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+MODEL+':generateContent',
{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':KEY},signal:ctl.signal,
body:JSON.stringify({systemInstruction:{parts:[{text:"Tu es Mayron IA. Reponds en francais, tres court: maximum 2 phrases. Direct, exact, sans inventer."}]},contents,generationConfig:{maxOutputTokens:120}})});
const d=await r.json().catch(()=>({}));console.log('Gemini status',r.status);
if(!r.ok)throw new Error((d.error&&d.error.message)||'Erreur Gemini');
const t=d.candidates&&d.candidates[0]&&d.candidates[0].content&&d.candidates[0].content.parts.map(p=>p.text||'').join('');
return (t||'Je n ai pas de reponse.').slice(0,600);}
const server=http.createServer(async(req,res)=>{
console.log(req.method,req.url);
const url=new URL(req.url,'http://x');
const html=(h,r)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(page(h,r));};
if(url.pathname=='/')return html([],'');
if(url.pathname=='/sante'){res.writeHead(200,{'Content-Type':'application/json'});
return res.end(JSON.stringify({ok:true,model:MODEL,cle_configuree:!!KEY}));}
if(url.pathname=='/chat'){
const q=url.searchParams.get('q')||'';
let hist=[];try{hist=JSON.parse(url.searchParams.get('h')||'[]');}catch(e){}
if(!Array.isArray(hist))hist=[];
if(!q){res.writeHead(302,{Location:'/'});return res.end();}
if(!KEY)return html(hist,'Erreur : cle Gemini non configuree.');
const ip=req.headers['x-forwarded-for']||'x';const now=Date.now();
const arr=(hits.get(ip)||[]).filter(t=>now-t<3600000);
if(arr.length>=120)return html(hist,'Limite atteinte, reessaie dans une heure.');
arr.push(now);hits.set(ip,arr);
try{const reply=await gemini(hist,q);
const nouveau=hist.concat([{r:'u',t:q},{r:'a',t:reply}]).slice(-6);
return html(nouveau.slice(0,-1),reply);}
catch(e){return html(hist,'Erreur : Gemini ne repond pas, reessaie.');}}
res.writeHead(404,{'Content-Type':'application/json'});res.end('{"error":"Route introuvable"}');
});
server.listen(PORT,()=>console.log('Mayron IA port '+PORT));
