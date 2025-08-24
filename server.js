// server.js
const express = require('express');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('public'));

const PROLOG_DIR = path.join(__dirname, 'prolog');
const PROLOG_MAIN = path.join(PROLOG_DIR, 'enquete.pl');
const PROLOG_FACTS = path.join(PROLOG_DIR, 'facts.pl');

function sanitizeAtom(a){
  if(!a || typeof a !== 'string') return null;
  const m = a.match(/^([a-zA-Z0-9_]+)$/);
  return m ? m[1] : null;
}

function execProlog(goal, cb){
  const args = ['-q', '-s', PROLOG_MAIN, '-g', goal, '-t', 'halt'];
  execFile('swipl', args, { maxBuffer: 1024*1024 }, (err, stdout, stderr) => {
    if(err) return cb(err, null, stderr || err.message);
    return cb(null, stdout, stderr);
  });
}

// POST /api/check -> { result, reasons, raw }
app.post('/api/check', (req, res) => {
  const suspect = sanitizeAtom(req.body.suspect);
  const crime = sanitizeAtom(req.body.crime);
  if(!suspect || !crime) return res.status(400).json({ error: 'invalid_input' });

  const goal = `api_verdict(${suspect},${crime})`;
  execProlog(goal, (err, stdout, stderr) => {
    if(err) return res.status(500).json({ error: 'prolog_failed', details: stderr || err.message });
    const out = stdout.trim().split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const resultLine = out.find(l => l.startsWith('RESULT:')) || '';
    const reasonsLine = out.find(l => l.startsWith('REASONS:')) || '';
    const result = resultLine.replace('RESULT:', '').trim();
    const reasonsStr = reasonsLine.replace('REASONS:', '').trim();
    let reasons = [];
    const m = reasonsStr.match(/\[(.*)\]/);
    if(m && m[1].trim().length){
      reasons = m[1].split(',').map(s => s.trim()).filter(Boolean);
    }
    res.json({ result, reasons, raw: out });
  });
});

// GET /api/proofs?suspect=X&crime=Y -> { proofs, raw }
app.get('/api/proofs', (req, res) => {
  const suspect = sanitizeAtom(req.query.suspect);
  const crime = sanitizeAtom(req.query.crime);
  if(!suspect || !crime) return res.status(400).json({ error: 'invalid_input' });
  const goal = `api_proofs(${suspect},${crime})`;
  execProlog(goal, (err, stdout, stderr) => {
    if(err) return res.status(500).json({ error: 'prolog_failed', details: stderr || err.message });
    const out = stdout.trim();
    let proofs = [];
    const m = out.match(/\[(.*)\]/);
    if(m && m[1].trim().length){ proofs = m[1].split(',').map(s=>s.trim()).filter(Boolean); }
    res.json({ proofs, raw: out });
  });
});

// GET /api/facts -> reads prolog/facts.pl
app.get('/api/facts', (req, res) => {
  fs.readFile(PROLOG_FACTS, 'utf8', (err, data) => {
    if(err) return res.status(500).json({ error: 'cannot_read_facts', details: err.message });
    const lines = data.split(/\r?\n/).map(l => l.trim()).filter(l => l.length && !l.startsWith('%'));
    res.json({ facts: lines });
  });
});

// POST /api/addFact { fact }
app.post('/api/addFact', (req, res) => {
  let fact = (req.body.fact || '').trim();
  if(!fact) return res.status(400).json({ error: 'no_fact' });
  if(!fact.endsWith('.')) fact += '.';
  if(!/^[a-zA-Z0-9_]+\(.+\)\.$/.test(fact)) return res.status(400).json({ error: 'invalid_fact_format' });
  fs.appendFile(PROLOG_FACTS, '\n' + fact + '\n', (err) => {
    if(err) return res.status(500).json({ error: 'append_failed', details: err.message });
    res.json({ ok: true, appended: fact });
  });
});

// POST /api/query { query }
app.post('/api/query', (req, res) => {
  const q = (req.body.query || '').trim();
  if(!q) return res.status(400).json({ error: 'no_query' });
  if(/[;&|<>$`]/.test(q)) return res.status(400).json({ error: 'unsafe_characters' });
  const qdot = q.endsWith('.') ? q : q + '.';
  const args = ['-q', '-s', PROLOG_MAIN, '-g', qdot, '-t', 'halt'];
  execFile('swipl', args, { maxBuffer: 1024*1024 }, (err, stdout, stderr) => {
    if(err) return res.status(500).json({ error: 'prolog_failed', details: stderr || err.message });
    res.json({ output: stdout.trim() });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
