// La libreria di Firebase per la lobby su più telefoni: si prende dal pacchetto ufficiale su npm e si tiene nel repository, così la pagina non carica codice da altri siti.
// Si lancia solo per cambiare versione: npm run librerie -- 13.5.1
// L'impronta di ogni file finisce in firebase/libreria.json, e «npm run check» la confronta: nessuno la può cambiare senza che si veda.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const RADICE = resolve(import.meta.dirname, '..'), DOVE = join(RADICE, 'sito/js/librerie'), FILE = ['firebase-app.js', 'firebase-database.js'], versione = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(versione ?? '')) { console.error('Quale versione? Per esempio: npm run librerie -- 13.5.1'); process.exit(1); }
const casa = mkdtempSync(join(tmpdir(), 'smash-librerie-'));
try {
  // npm controlla da sé che il pacchetto sia quello pubblicato: l'impronta «integrity» è la sua
  const [p] = JSON.parse(execFileSync('npm', ['pack', `firebase@${versione}`, '--json', '--pack-destination', casa], { encoding: 'utf8', shell: process.platform === 'win32' }));
  execFileSync('tar', ['-xzf', p.filename, ...FILE.map((f) => `package/${f}`)], { cwd: casa }); mkdirSync(DOVE, { recursive: true }); const impronte = {};
  for (const f of FILE) {
    // Due ritocchi: l'altro file si prende da qui e non dal sito di Google, e niente indirizzo della mappa dei sorgenti, che non c'è
    const t = readFileSync(join(casa, 'package', f), 'utf8').replaceAll(`https://www.gstatic.com/firebasejs/${versione}/`, './').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n'); if (/from\s*["']https?:/.test(t)) throw new Error(`${f} importa ancora da un altro sito`);
    const finale = `/* Firebase JS SDK ${versione}, Copyright Google LLC, Apache License 2.0. Modificato per Smash!: l'altro file si importa da qui accanto, tolto l'indirizzo della mappa dei sorgenti (scripts/librerie.mjs). */\n${t}`;
    writeFileSync(join(DOVE, f), finale); impronte[f] = createHash('sha256').update(finale).digest('hex');
  }
  writeFileSync(join(RADICE, 'firebase/libreria.json'), `${JSON.stringify({ pacchetto: `firebase@${versione}`, integrity: p.integrity, file: impronte }, null, 2)}\n`); console.log(`firebase ${versione}: ${Object.entries(impronte).map(([f, h]) => `${f} ${h.slice(0, 12)}…`).join(', ')}\nAdesso «npm run prepara», le prove, e una riga nel CHANGELOG.`);
} finally { rmSync(casa, { recursive: true, force: true }); }
