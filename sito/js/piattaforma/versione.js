// Scritto da «npm run prepara» a partire da version.json e links.json: non modificarlo a mano.
export const VERSIONE = '1.2.0';
export const DATA = '2026-12-29';
export const NOVITA = [
  'Una sezione «Aggiornamenti» nelle Impostazioni: che versione hai, che cosa porta quella nuova, e lo scaricamento seguito passo per passo',
  'Sul sito c\'è la pagina «Scarica l\'app»: l\'APK arriva direttamente dall\'ultima release di GitHub, e spiega come si installa',
  'Ognuno dal suo telefono: crea una lobby, gli altri entrano con il QR, il link o un codice. Fino a 30 persone, anche lontane',
  'Classifiche dal vivo: Smash, Pass, Mega, Soundboard e pulsante per pulsante. Chi le vede lo decide l\'host',
  'Votazioni anonime con domande e risposte libere: i risultati compaiono a tutti nello stesso momento',
  'Reazioni con qualsiasi emoji della tastiera, e una barra rapida da comporre con le tue',
  'A fine serata premi sui numeri veri e un riepilogo da condividere, come immagine o con un link',
  'Da soli non cambia niente: senza account, e anche senza rete',
  'Corretto: aprendo l\'app Android e uscendo subito compariva un errore, e l\'audio restava acceso in sottofondo',
  'Corretto: con Firefox dal 115 al 124 un pulsante con un\'emoji come icona impediva di leggere i dati; su un telefono affaticato due tocchi svelti potevano valere doppio, o perdersi'
];
export const COLLEGAMENTI = {
  github: {
    url: 'https://github.com/MashaUP/Smash',
    enabled: true,
    label: 'GitHub'
  },
  discord: {
    url: 'https://discord.gg/EPsbQCuAkx',
    enabled: true,
    label: 'Discord'
  },
  kofi: {
    url: 'https://ko-fi.com/mashaup',
    enabled: true,
    label: 'Ko-fi'
  },
  documentation: {
    url: 'https://github.com/MashaUP/Smash#readme',
    enabled: true,
    label: 'Guida'
  },
  changelog: {
    url: 'https://github.com/MashaUP/Smash/blob/main/CHANGELOG.md',
    enabled: true,
    label: 'Novità'
  },
  bugs: {
    url: 'https://github.com/MashaUP/Smash/issues/new?template=bug.yml',
    enabled: true,
    label: 'Segnala un problema'
  },
  ideas: {
    url: 'https://github.com/MashaUP/Smash/issues/new?template=idea.yml',
    enabled: true,
    label: 'Proponi un\'idea'
  },
  android: {
    url: 'https://github.com/MashaUP/Smash/releases/latest',
    enabled: true,
    label: 'App Android'
  },
  site: {
    url: 'https://mashaup.github.io/Smash/',
    enabled: true,
    label: 'Smash! nel browser'
  }
};
