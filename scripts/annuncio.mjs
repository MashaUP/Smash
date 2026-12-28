// Annuncia una release su Discord. Lo lancia release.yml, dopo aver chiesto a GitHub com'è fatta la release:
//   gh release view v1.0.0 --json tagName,name,body,url,publishedAt,isPrerelease,assets > release.json
//   node scripts/annuncio.mjs release.json           lo manda (serve DISCORD_WEBHOOK_URL)
//   node scripts/annuncio.mjs release.json --prova   mostra il messaggio e non manda niente
import { appendFileSync, readFileSync } from 'node:fs';

/** Le due immagini del messaggio, prese dal repository com'era a quella versione. */
export const IMMAGINI = { icona: 'sito/icone/icona-512.png', scena: 'sito/icone/anteprima.png' };
const APK = /^Smash(-prova)?\.apk$/, MASSIMO = 1500;

/** Il testo della release come lo sa mostrare Discord: niente HTML né immagini, titoli fino al terzo livello, e se è lungo ci si ferma alla fine di una riga. */
export function testoPerDiscord(t = '', dove = '') {
  const pulito = t.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<\/?(?!https?:)[a-z][^<>]*>/gi, '').replace(/^#{4,}\s+(.+)$/gm, '**$1**').replace(/\n{3,}/g, '\n\n').trim();
  if (pulito.length <= MASSIMO) return pulito;
  const fine = Math.max(pulito.lastIndexOf('\n', MASSIMO), pulito.lastIndexOf('. ', MASSIMO) + 1), taglio = pulito.slice(0, fine > MASSIMO / 2 ? fine : MASSIMO).trimEnd();
  return `${taglio}\n\n[Continua a leggere](${dove})`;
}

/** @param {{ tagName: string, name?: string, body?: string, url: string, publishedAt?: string, isPrerelease?: boolean, assets?: { name: string, size?: number }[] }} r @param {string} repo */
export function messaggio(r, repo) {
  const [proprietario, nome] = repo.split('/'), file = `https://raw.githubusercontent.com/${repo}/${r.tagName}`, apk = r.assets?.find((a) => APK.test(a.name));
  const campi = [{ name: 'Nel browser', value: `[Apri Smash!](https://${proprietario.toLowerCase()}.github.io/${nome}/)`, inline: true }];
  // Solo un APK che c'è davvero: se la costruzione non è riuscita, il link porterebbe a una pagina vuota
  if (apk) campi.push({ name: apk.name.includes('-prova') ? 'Android (versione di prova)' : 'Android', value: `[Scarica l’APK](https://github.com/${repo}/releases/download/${r.tagName}/${apk.name})${apk.size ? `, ${(apk.size / 1e6).toFixed(1).replace('.', ',')} MB` : ''}`, inline: true });
  return {
    username: 'Smash!', avatar_url: `${file}/${IMMAGINI.icona}`, allowed_mentions: { parse: [] },
    embeds: [{ title: `${(r.name || `Smash! ${r.tagName}`).slice(0, 230)}${r.isPrerelease ? ' (anteprima)' : ''}`, url: r.url, color: 0x2ee6a6, description: testoPerDiscord(r.body, r.url), fields: campi, image: { url: `${file}/${IMMAGINI.scena}` }, ...(r.publishedAt ? { timestamp: r.publishedAt } : {}) }],
  };
}

export const eWebhook = (url) => /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+$/.test(url);

/** Manda e restituisce com'è andata. Se Discord chiede di aspettare si aspetta; con qualunque altro errore ci si ferma, perché il messaggio potrebbe essere arrivato lo stesso. */
export async function manda(corpo, url, { prendi = fetch, aspetta = (s) => new Promise((ok) => setTimeout(ok, s * 1000)) } = {}) {
  for (let volta = 1; ; volta++) {
    let r; try { r = await prendi(`${url}?wait=true`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(20_000) }); } catch (e) { return { bene: false, perche: `Discord non ha risposto (${e?.name ?? 'errore'}). Guarda nel canale se è arrivato, prima di rimandarlo.` }; }
    if (r.status === 200 || r.status === 204) return { bene: true, perche: 'Annuncio mandato.' };
    if (r.status === 429 && volta < 4) { const s = Number(r.headers.get('retry-after')) || 5; if (s <= 60) { await aspetta(s); continue; } }
    return { bene: false, perche: r.status === 401 || r.status === 404 ? 'Discord non riconosce più questo webhook: creane un altro e aggiorna il segreto DISCORD_WEBHOOK_URL.' : `Discord ha risposto ${r.status}: i file sono già nella release, manca solo l’annuncio.` };
  }
}

const COME = `### Annuncio su Discord non mandato

Manca il segreto \`DISCORD_WEBHOOK_URL\`. Per averlo:

1. Discord: ingranaggio del canale › Integrazioni › Webhook › Nuovo webhook › Copia URL.
2. GitHub: Settings › Secrets and variables › Actions › New repository secret, con quel nome e quell'indirizzo.
3. Actions › Release › Run workflow, scrivi il tag e spunta «Manda solo l'annuncio».
`;

if (process.argv[1]?.endsWith('annuncio.mjs')) {
  const r = JSON.parse(readFileSync(process.argv[2], 'utf8')), corpo = messaggio(r, process.env.GITHUB_REPOSITORY ?? 'MashaUP/Smash'), url = (process.env.DISCORD_WEBHOOK_URL ?? '').trim(), riepilogo = (t) => { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${t}\n`); };
  if (process.argv.includes('--prova')) console.log(JSON.stringify(corpo, null, 2));
  else if (!url) { console.log('::warning::Nessun annuncio: manca il segreto DISCORD_WEBHOOK_URL. Nel riepilogo c’è scritto come aggiungerlo.'); riepilogo(COME); }
  else if (!eWebhook(url)) { console.log('::error::DISCORD_WEBHOOK_URL non è l’indirizzo di un webhook di Discord.'); process.exitCode = 1; }
  else { const e = await manda(corpo, url); console.log(e.bene ? e.perche : `::error::${e.perche}`); riepilogo(e.perche); if (!e.bene) process.exitCode = 1; }
}
