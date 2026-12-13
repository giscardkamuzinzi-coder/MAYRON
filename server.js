const http = require('http');
const PORT = process.env.PORT || 3000;
const KEY = process.env.GROK_API_KEY;
const MODEL = process.env.GROK_MODEL || 'grok-4-latest';
const hits = new Map();
function send(res, code, obj) {
  res.writeHead(code, {'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});
  res.end(JSON.stringify(obj));
}
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method === 'GET' && req.url === '/') return send(res, 200, {ok:true, app:'Mayron IA serveur', model:MODEL, cle_configuree:!!KEY});
  if (req.method !== 'POST' || req.url !== '/chat') return send(res, 404, {error:'Route introuvable'});
  if (!KEY) return send(res, 500, {error:'Cle Grok non configuree sur le serveur'});
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'inconnu';
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 3600000);
  if (arr.length >= 30) return send(res, 429, {error:'Limite atteinte, reessaie dans une heure'});
  arr.push(now); hits.set(ip, arr);
  let body = '';
  req.on('data', c => body += c);
  req.on('end', async () => {
    try {
      const {messages} = JSON.parse(body || '{}');
      if (!Array.isArray(messages) || !messages.length) return send(res, 400, {error:'messages manquant'});
      const r = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {'Content-Type':'application/json', 'Authorization':'Bearer ' + KEY},
        body: JSON.stringify({model:MODEL, temperature:0.7, messages:[
          {role:'system', content:"Tu es Mayron IA, assistant intelligent, precis et direct. Reponds en francais sauf si l'utilisateur ecrit dans une autre langue. Donne d'abord la reponse directe en premiere phrase, puis 2 a 3 details courts. Ne mens pas, n'invente pas. Reste sur le sujet."},
          ...messages.slice(-20)
        ]})
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) return send(res, r.status, {error:(data.error && data.error.message) || 'Erreur Grok ' + r.status});
      send(res, 200, {reply:data.choices[0].message.content});
    } catch (e) { send(res, 500, {error:'Erreur serveur: ' + e.message}); }
  });
});
server.listen(PORT, () => console.log('Mayron IA serveur sur le port ' + PORT));
