// Tutto ciò che si trova già dentro l'app: suoni, pacchetti, Soundboard pronte.
//
// Aggiungere un pacchetto: i file in sito/suoni, una riga per suono in SUONI, una voce in PACCHETTI. Nient'altro: elenchi, anteprime e Random lo trovano da soli.
// Il primo suono di ogni elenco è quello di serie del pacchetto.

/** nome: come si legge nell'app. icona e colore valgono per la Soundboard. giro: durata esatta, in secondi, delle basi che si ripetono senza stacchi. */
export const SUONI = {
  'smash-lui': { nome: 'Lui', nota: 'Voce maschile, decisa' },
  'smash-lei': { nome: 'Lei', nota: 'Voce femminile, squillante' },
  'smash-profonda': { nome: 'Profonda', nota: 'Bassa, dal fondo della caverna' },
  'smash-gruppo': { nome: 'Tutti insieme', nota: 'Una compagnia intera che urla' },
  'smash-annunciatore': { nome: 'Annunciatore', nota: 'Da torneo di picchiaduro' },
  'smash-robot': { nome: 'Robot', nota: 'Voce metallica' },
  'smash-chip': { nome: '8 bit', nota: 'Senza parole: sale ed esplode' },
  'smash-distorta': { nome: 'Distorta', nota: 'Altoparlanti sul punto di rompersi' },
  'smash-esagerata': { nome: 'Esagerata', nota: 'SMAAAASH, senza vergogna' },
  'smash-scoiattolo': { nome: 'Scoiattolo', nota: 'Piccola, veloce, acutissima' },
  'smash-eco': { nome: 'Eco', nota: 'Rimbalza tra le montagne' },
  'pass-lui': { nome: 'Lui', nota: 'Voce maschile, secca' },
  'pass-lei': { nome: 'Lei', nota: 'Voce femminile, squillante' },
  'pass-profonda': { nome: 'Profonda', nota: 'Bassa e definitiva' },
  'pass-gruppo': { nome: 'Tutti insieme', nota: 'Bocciato all’unanimità' },
  'pass-annunciatore': { nome: 'Annunciatore', nota: 'Da torneo di picchiaduro' },
  'pass-robot': { nome: 'Robot', nota: 'Voce metallica' },
  'pass-chip': { nome: '8 bit', nota: 'Senza parole: due note che scendono' },
  'pass-distorta': { nome: 'Distorta', nota: 'Altoparlanti sul punto di rompersi' },
  'pass-esagerata': { nome: 'Esagerata', nota: 'Paaaaass, con un sospiro' },
  'pass-scoiattolo': { nome: 'Scoiattolo', nota: 'Piccola, veloce, acutissima' },
  'pass-eco': { nome: 'Eco', nota: 'Rimbalza e se ne va' },
  'mega-smash-classic': { nome: 'Mega Classic', nota: 'Coro, colpo e applausi' },
  'mega-smash-arcade': { nome: 'Mega Arcade', nota: 'Annunciatore ed esplosione' },
  'mega-smash-meme': { nome: 'Mega Meme', nota: 'Trombetta e urlo fuori controllo' },
  'mega-pass-classic': { nome: 'Mega Classic', nota: 'Coro, colpo e pubblico deluso' },
  'mega-pass-arcade': { nome: 'Mega Arcade', nota: 'Annunciatore e partita persa' },
  'mega-pass-meme': { nome: 'Mega Meme', nota: 'Lamento e trombone triste' },

  bruh: { nome: 'Bruh', icona: 'mah', colore: 0 },
  wow: { nome: 'Wow', icona: 'stella-cadente', colore: 1 },
  fail: { nome: 'Fail', icona: 'ko', colore: 2 },
  applausi: { nome: 'Applausi', icona: 'applausi', colore: 3 },
  risate: { nome: 'Risate', icona: 'sorriso', colore: 4 },
  boom: { nome: 'Boom', icona: 'bomba', colore: 5 },
  trombetta: { nome: 'Trombetta', icona: 'trombetta', colore: 6 },
  bonk: { nome: 'Bonk', icona: 'martello', colore: 7 },
  uuuh: { nome: 'Uuuh', icona: 'occhi', colore: 8 },
  tada: { nome: 'Ta-dà', icona: 'coriandoli', colore: 1 },
  battuta: { nome: 'Ba dum tss', icona: 'maschera', colore: 4 },
  rullo: { nome: 'Rullo', icona: 'tamburo', colore: 7 },
  suspense: { nome: 'Suspense', icona: 'detective', colore: 8 },
  grilli: { nome: 'Grilli', icona: 'notte', colore: 5 },
  giusto: { nome: 'Giusto', icona: 'si', colore: 3 },
  sbagliato: { nome: 'Sbagliato', icona: 'no', colore: 2 },
  arbitro: { nome: 'Arbitro', icona: 'fischietto', colore: 6 },
  campanella: { nome: 'Campanella', icona: 'campanella', colore: 1 },
  boing: { nome: 'Boing', icona: 'molla', colore: 3 },
  pernacchia: { nome: 'Pernacchia', icona: 'aria', colore: 7 },
  papera: { nome: 'Papera', icona: 'uccello', colore: 1 },
  pop: { nome: 'Pop', icona: 'palloncino', colore: 9 },
  coulisse: { nome: 'Su e giù', icona: 'onda', colore: 4 },
  grattata: { nome: 'Grattata', icona: 'vinile', colore: 8 },
  fruscio: { nome: 'Fruscio', icona: 'tornado', colore: 5 },
  conto: { nome: '3, 2, 1', icona: 'timer', colore: 6 },
  vittoria: { nome: 'Vittoria', icona: 'coppa', colore: 1 },
  'game-over': { nome: 'Game over', icona: 'teschio', colore: 2 },
  'base-festa': { nome: 'Festa', icona: 'strobo', colore: 9, giro: (16 * 60) / 124 },
  'base-relax': { nome: 'Relax', icona: 'cuffie', colore: 4, giro: (8 * 60) / 84 },
  'base-quiz': { nome: 'Quiz', icona: 'quiz', colore: 8, giro: (16 * 60) / 112 },
  'base-8bit': { nome: '8 bit', icona: 'gioco', colore: 3, giro: (16 * 60) / 150 },
};
/** I file delle basi cominciano con questo pezzetto già sentito: il giro parte da qui. */
export const BORDO_GIRO = 0.08;

export const PACCHETTI = [
  {
    id: 'classic', nome: 'Classic', descrizione: 'Voci pulite e decise. Quello che ti aspetti.',
    smash: ['smash-lui', 'smash-lei', 'smash-profonda', 'smash-gruppo'], pass: ['pass-lui', 'pass-lei', 'pass-profonda', 'pass-gruppo'], megaSmash: ['mega-smash-classic'], megaPass: ['mega-pass-classic'],
  },
  {
    id: 'arcade', nome: 'Arcade', descrizione: 'Annunciatore, robot e 8 bit da sala giochi.',
    smash: ['smash-annunciatore', 'smash-robot', 'smash-chip'], pass: ['pass-annunciatore', 'pass-robot', 'pass-chip'], megaSmash: ['mega-smash-arcade'], megaPass: ['mega-pass-arcade'],
  },
  {
    id: 'meme', nome: 'Meme', descrizione: 'Voci distorte, esagerate e fuori scala.',
    smash: ['smash-distorta', 'smash-esagerata', 'smash-scoiattolo', 'smash-eco'], pass: ['pass-distorta', 'pass-esagerata', 'pass-scoiattolo', 'pass-eco'], megaSmash: ['mega-smash-meme'], megaPass: ['mega-pass-meme'],
  },
];

/** Soundboard pronte: ogni pulsante è [suono, colore, si ripete]. */
const b = (...suoni) => suoni.map((s) => [s, SUONI[s].colore, !!SUONI[s].giro]);
export const MODELLI = {
  meme: {
    nome: 'Meme', pagine: [
      { nome: 'Meme', pulsanti: b('bruh', 'wow', 'fail', 'applausi', 'risate', 'boom', 'trombetta', 'bonk', 'uuuh') },
      { nome: 'Reaction', pulsanti: b('tada', 'battuta', 'rullo', 'suspense', 'grilli', 'giusto', 'sbagliato', 'arbitro', 'campanella') },
      { nome: 'Funny', pulsanti: b('boing', 'pernacchia', 'papera', 'pop', 'coulisse', 'grattata') },
    ],
  },
  music: {
    nome: 'Music', pagine: [
      { nome: 'Basi', pulsanti: b('base-festa', 'base-relax', 'base-quiz', 'base-8bit') },
      { nome: 'Stacchi', pulsanti: b('vittoria', 'game-over', 'conto', 'fruscio', 'rullo', 'grattata') },
    ],
  },
};

/** I suoni tra cui scegliere per un pulsante della Soundboard, divisi per genere. */
export const GENERI = [
  { nome: 'Effetti', suoni: Object.keys(SUONI).filter((s) => SUONI[s].icona && !SUONI[s].giro) },
  { nome: 'Basi che si ripetono', suoni: Object.keys(SUONI).filter((s) => SUONI[s].giro) },
  { nome: 'Smash', suoni: PACCHETTI.flatMap((p) => p.smash) },
  { nome: 'Pass', suoni: PACCHETTI.flatMap((p) => p.pass) },
  { nome: 'Mega', suoni: PACCHETTI.flatMap((p) => [...p.megaSmash, ...p.megaPass]) },
];

export const esiste = (s) => Object.hasOwn(SUONI, s);
export const percorso = (s) => `suoni/${s}.mp3`;
