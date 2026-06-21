# Explain

Explain e un MVP di social verticale in cui si possono pubblicare solo video che spiegano qualcosa.

Regola madre: "Se non spiega qualcosa, non appartiene a Explain."

## Stack

- Backend: Node.js, Express, SQLite, JWT, bcrypt, Multer
- Mobile: React Native con Expo
- Admin: React + Vite
- Test: Jest + Supertest
- Storage MVP: filesystem locale in `backend/uploads`

## Struttura

```text
explain/
  apps/
    mobile/
    admin/
  backend/
    src/
      controllers/
      filters/
      middleware/
      models/
      routes/
      services/
      tests/
    uploads/
```

## Avvio

```bash
cd explain
npm install
npm run dev:backend
npm run dev:mobile
npm run dev:admin
```

Backend: `http://localhost:4000`

Admin: `http://localhost:5173`

Account seed:

- Explainer: `arianna@example.com` / `password123`
- Admin: `admin@example.com` / `admin123`

## App mobile (iOS e Android)

L'app Expo in `apps/mobile` e ora configurata come progetto reale.

Design system centralizzato in `src/theme.js` (colori, spaziature, tipografia,
raggi, ombre) e libreria di componenti condivisi in `src/components.js`
(`Button`, `Field`, `Card`, `Chip`, `Badge`, `Avatar`, `EmptyState`, ...).
Le schermate non usano piu valori hex sparsi.

Branding versionabile: gli asset in `apps/mobile/assets` (icona, adaptive icon
Android, splash, favicon) sono generati da un marchio SVG.

```bash
cd apps/mobile
npm run assets   # rigenera le icone (richiede sharp: npm i -D sharp)
```

Config nativa in `app.json`: `bundleIdentifier`/`package` `com.explain.app`,
adaptive icon, splash, permessi minimi, supporto tablet.

### Backend da device fisico

`src/api.js` risolve l'URL del backend in automatico:

1. `expo.extra.apiBaseUrl` in `app.json` oppure `EXPO_PUBLIC_API_BASE_URL`
2. l'host che serve Metro (device fisico in LAN)
3. `10.0.2.2` su emulatore Android, `localhost` altrove

Per puntare a un backend specifico imposta `extra.apiBaseUrl` in `app.json`.

### Build

```bash
npm install -g eas-cli
eas build --platform ios
eas build --platform android
```

## API principali

Auth:

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

Feed:

- `GET /feed`
- `GET /videos/:id`
- `POST /videos/:id/save`
- `POST /videos/:id/feedback`

Upload:

- `POST /videos/upload`
- `GET /videos/me`
- `DELETE /videos/:id`

Questions:

- `GET /videos/:id/questions`
- `POST /videos/:id/questions`
- `POST /questions/:id/answer`

Requests:

- `POST /requests`
- `GET /requests`
- `POST /requests/:id/vote`
- `POST /requests/:id/answer-video`

Premium mock:

- `POST /premium/subscribe`
- `GET /premium/status`

Wallet e creator economy mock:

- `GET /wallet`
- `POST /wallet/top-up`
- `POST /videos/:id/support`
- `POST /wallet/payout`
- `GET /wallet/payouts`

Admin:

- `GET /admin/videos`
- `GET /admin/videos/:id`
- `POST /admin/videos/:id/approve`
- `POST /admin/videos/:id/reject`
- `DELETE /admin/videos/:id`
- `GET /admin/users`
- `GET /admin/reports`
- `GET /admin/transactions`
- `GET /admin/payouts`

## Moderazione MVP

La pipeline e modulare e vive in `backend/src/filters`:

- `checkOriginality(content)`: calcola e confronta hash file
- `checkExplanationQuality(content)`: premia titoli che iniziano con "Spiego" e penalizza vaghezza/promozione
- `checkSafety(content)`: mock configurabile per categorie di rischio
- `checkAdvertising(content)`: blocca sponsor, codici sconto, affiliate, call to action e servizi promossi
- `checkSourceQuality(content)`: verifica fonte, contesto o ragionamento sufficiente

Decisione:

- `fail`: video rifiutato
- `review`: video pending per revisione manuale
- `pass`: video approvato automaticamente

## Ranking feed

Formula MVP:

```text
score =
completion_rate * 0.30
+ save_rate * 0.20
+ clear_feedback_rate * 0.20
+ useful_feedback_rate * 0.15
+ source_quality_score * 0.10
- skip_rate * 0.20
- confused_feedback_rate * 0.20
- advertising_score * 0.30
```

Il feed ordina video approvati per score e freschezza. Non ci sono like classici, view pubbliche o commenti liberi.

## Creator Economy MVP

Ogni utente puo diventare creator pubblicando spiegazioni approvate. Sotto ogni video c'e il tasto `Supporta`.

Regole implementate:

- supporto minimo: `0,01 EUR`
- importi suggeriti mobile: `0,01`, `0,05`, `0,10`, `0,50`, `1`, `2`, importo personalizzato
- creator: `90%` del netto disponibile
- Explain: `10%`
- commissioni store, provider e payout tracciate in campi separati
- nessun pagamento modifica `video_scores`
- nessun supporto sblocca contenuti, badge obbligatori, messaggi privati o visibilita

Tabelle:

- `wallets`
- `wallet_transactions`
- `creator_balances`
- `creator_payouts`

Provider futuri previsti:

- Apple In-App Purchase
- Google Play Billing
- Stripe Connect dove consentito
- soglia minima payout
- verifica identita creator
- fiscalita creator
- report transazioni e storico supporti

## Test

```bash
cd explain
npm test
```

Copertura minima:

- duplicato file hash
- video senza titolo spiegazione
- segnali pubblicitari
- video senza fonte
- ranking feed
- creazione richiesta
- domanda sotto video

## Pronto per estensioni reali

Il backend separa storage, moderazione, scoring e monetizzazione mock. I punti naturali di sostituzione sono:

- storage locale -> S3 o Supabase Storage
- filtri mock -> servizi di moderazione e trascrizione reali
- subscription mock -> Stripe o provider equivalente
- creator rewards mock -> ledger pagamenti reale
