// public/app.js
async function apiFetch(url, opts){
    try{
      const r = await fetch(url, opts);
      const j = await r.json();
      return j;
    } catch(e){
      return { error: 'network_error', details: e.message };
    }
  }
  
  const suspectEl = document.getElementById('suspect');
  const crimeEl = document.getElementById('crime');
  const factsEl = document.getElementById('facts');
  const consoleEl = document.getElementById('console');
  const reasonsEl = document.getElementById('reasons');
  
  function log(msg){
    consoleEl.value = msg + "\n" + consoleEl.value;
  }
  
  async function loadFacts(){
    const res = await apiFetch('/api/facts');
    if(res.error){ log('Erreur facts: ' + JSON.stringify(res)); factsEl.textContent = '(erreur)'; return; }
    factsEl.textContent = res.facts.join('\n') || '(aucun)';
    const suspects = new Set();
    const crimes = new Set();
    res.facts.forEach(f => {
      const m = f.match(/^([a-zA-Z0-9_]+)\(([a-zA-Z0-9_]+)\s*,\s*([a-zA-Z0-9_]+)\)\./);
      if(m){
        const pred = m[1], a = m[2], b = m[3];
        suspects.add(a);
        crimes.add(b);
      }
    });
    if(suspects.size === 0) ['john','mary','alice','bruno','sophie'].forEach(s=>suspects.add(s));
    if(crimes.size === 0) ['assassinat','vol','escroquerie'].forEach(c=>crimes.add(c));
    suspectEl.innerHTML = '';
    Array.from(suspects).forEach(s => { const opt = document.createElement('option'); opt.value = s; opt.textContent = s; suspectEl.appendChild(opt); });
    crimeEl.innerHTML = '';
    Array.from(crimes).forEach(c => { const opt = document.createElement('option'); opt.value = c; opt.textContent = c; crimeEl.appendChild(opt); });
  }
  
  document.getElementById('refreshBtn').addEventListener('click', loadFacts);
  
  document.getElementById('checkBtn').addEventListener('click', async () => {
    const suspect = suspectEl.value;
    const crime = crimeEl.value;
    if(!suspect || !crime) return alert('Choisis suspect et crime');
    const res = await apiFetch('/api/check', {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ suspect, crime })
    });
    if(res.error) { log('Erreur check: ' + JSON.stringify(res)); reasonsEl.textContent = '(erreur)'; return; }
    log(`Verdict pour ${suspect}, ${crime} -> ${res.result}`);
    reasonsEl.textContent = Array.isArray(res.reasons) && res.reasons.length ? res.reasons.join(', ') : '(aucune)';
  });
  
  document.getElementById('proofsBtn').addEventListener('click', async () => {
    const suspect = suspectEl.value;
    const crime = crimeEl.value;
    if(!suspect || !crime) return alert('Choisis suspect et crime');
    const res = await apiFetch(`/api/proofs?suspect=${encodeURIComponent(suspect)}&crime=${encodeURIComponent(crime)}`);
    if(res.error) log('Erreur proofs: ' + JSON.stringify(res));
    else log(`Preuves pour ${suspect}, ${crime} -> ${res.proofs.join(', ')}`);
  });
  
  document.getElementById('addFactBtn').addEventListener('click', async () => {
    const fact = document.getElementById('factInput').value.trim();
    if(!fact) return alert('Saisis un fait Prolog.');
    const res = await apiFetch('/api/addFact', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ fact }) });
    if(res.error) log('Erreur addFact: ' + JSON.stringify(res)); else { log('Fait ajouté: ' + res.appended); }
  });
  
  document.getElementById('addAndReloadBtn').addEventListener('click', async () => {
    await document.getElementById('addFactBtn').click();
    setTimeout(loadFacts, 400);
  });
  
  document.getElementById('runQueryBtn').addEventListener('click', async () => {
    const q = document.getElementById('queryInput').value.trim();
    if(!q) return alert('Saisis une requête Prolog.');
    const res = await apiFetch('/api/query', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ query: q }) });
    if(res.error) log('Erreur query: ' + JSON.stringify(res)); else log('Query output:\n' + res.output);
  });
  
  loadFacts();
  