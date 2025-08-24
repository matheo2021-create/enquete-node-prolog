# Enquête PROLOG — Node.js + SWI-Prolog

Petit projet : API Node.js (Express) qui invoque SWI-Prolog pour exécuter la logique Prolog d'une enquête (culpabilité, preuves...). Une interface web consomme l'API.

## Pré-requis

- Node.js (14+)
- SWI-Prolog (commande `swipl` accessible dans le PATH)
- Installation

1. Cloner le dépôt
2. `cd enquete-node-prolog`
3. `npm install`
4. `npm start`
5. Ouvrir `http://localhost:3000/`

## Endpoints principaux

- `POST /api/check` {suspect, crime} -> `{ result }`
- `GET /api/proofs?suspect=X&crime=Y` -> `{ proofs_raw }`
- `GET /api/facts` -> `{ facts: [...] }`
- `POST /api/addFact` { fact } -> append dans `prolog/facts.pl`
- `POST /api/query` { query } -> exécute requête Prolog (usage limité; attention sécurité)
