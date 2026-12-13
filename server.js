const http=require('http');
const PORT=process.env.PORT||3000;
const KEY=process.env.GEMINI_API_KEY;
const MODEL=process.env.GEMINI_MODEL||'gemini-2.5-flash';
const hits=new Map();
const PAGE=`<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mayron__🇲🇫 IA</title>
<style>body{margin:0;font-family:Arial;background:#050510;color:#fff;display:flex;flex-direction:column;height:100dvh}
header{padding:16px;text-align:center;background:linear-gradient(90deg,#001a66,#3b0066)}
h1{margin:0;font-size:24px;text-shadow:0 0 18px #00cfff}small{color:#bcd}
#chat{flex:1;overflow:auto;padding:14px}.msg{max-width:85%;padding:11px 14px;border-radius:16px;margin:8px 0;line-height:1.45;white-space:pre-wrap}
.me{background:linear-gradient(90deg,#0057ff,#8a2cff);margin-left:auto}.ai{background:#1a1a35;border:1px solid #6a2cff}
.bar{display:flex;gap:8px;padding:12px;background:#0a0a20}input{flex:1;padding:13px;border-radius:24px;border:1px solid #334;background:#111;color:#fff;font-size:16px}
button{padding:0 20px;border:0;border-radius:24px;background:linear-gradient(90deg,#00cfff,#8a2cff);color:#fff;font-weight:bold}</style></head><body>
<header><h1>Mayron__🇲🇫 IA</h1><small>L'intelligence du futur, à portée de main.</small></header>
<div id="chat"><div class="msg ai">Bonjour, je suis Mayron__🇲🇫 IA. Pose-moi ta question.</div></div>
<div class="bar"><input id="q" placeholder="Écris ta question..." onkeydown="if(event.key==='Enter')ask()"><button onclick="ask()">Envoyer</button></div>
<script>
const history=[];
function add(w,t){const d=document.createElement('div');d.className='msg '+w;d.textContent=t;document.getElementById('chat').appendChild(d);d.scrollIntoView();return d;}
async function ask(){const q=document.getElementById('q');const text=q.value.trim();if(!text)return;q.value='';
add('me',text);history.push({role:'user',content:text});const wait=add('ai','Mayron réfléchit...');
try{const r=await fetch('/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history})});
const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Erreur '+r.status);
wait.textContent=data.reply;history.push({role:'assistant',content:data.reply});}
catch(e){wait.textContent='Erreur : '+e.message;}}
<\/script></body></html>`;
function send(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});res.end(JSON.stringify(obj));}
const server=http.createServer(async(req,res)=>{
if(req.method==='OPTIONS')return send(res,204,{});
if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(PAGE);}
if(req.method==='GET'&&req.url==='/sante')return send(res,200,{ok:true,app:'Mayron IA serveur',model:MODEL,cle_configuree:!!KEY});
if(req.method!=='POST'||req.url!=='/chat')return send(res,404,{error:'Route introuvable'});
if(!KEY)return send(res,500,{error:'Cle Gemini non configuree sur le serveur'});
const ip=req.headers['x-forwarded-for']||req.socket.remoteAddress||'inconnu';
const now=Date.now();const arr=(hits.get(ip)||[]).filter(t=>now-t<3600000);
if(arr.length>=30)return send(res,429,{error:'Limite atteinte, reessaie dans une heure'});
arr.push(now);hits.set(ip,arr);
let body='';req.on('data',c=>body+=c);
req.on('end',async()=>{try{
const{messages}=JSON.parse(body||'{}');
if(!Array.isArray(messages)||!messages.length)return send(res,400,{error:'messages manquant'});
const contents=messages.slice(-20).map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:String(m.content||'')}]}));
const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+MODEL+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':KEY},body:JSON.stringify({systemInstruction:{parts:[{text:"Tu es Mayron IA, assistant intelligent, precis et direct. Reponds en francais sauf si l'utilisateur ecrit dans une autre langue. Donne d'abord la reponse directe en premiere phrase, puis 2 a 3 details courts. Ne mens pas, n'invente pas. Reste sur le sujet."}]},contents})});
const data=await r.json().catch(()=>({}));
if(!r.ok)return send(res,r.status,{error:(data.error&&data.error.message)||'Erreur Gemini '+r.status});
const reply=data.candidates&&data.candidates[0]&&data.candidates[0].content&&data.candidates[0].content.parts.map(p=>p.text||'').join('');
send(res,200,{reply:reply||'Je n ai pas de reponse.'});
}catch(e){send(res,500,{error:'Erreur serveur: '+e.message});}});
});
server.listen(PORT,()=>console.log('Mayron IA serveur sur le port '+PORT));
