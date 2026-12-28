// Scritto da «npm run prepara» a partire da version.json e links.json: non modificarlo a mano.
export const VERSIONE = '1.0.0';
export const DATA = '2026-12-28';
export const NOVITA = [
  'Prima versione: due pulsanti, Smash e Pass, e il suono parte all\'istante',
  'Tre pacchetti di voci, ventidue varianti, e «a caso» per averne una diversa ogni volta',
  'Tieni premuto per Mega Smash e Mega Pass',
  'Soundboard con 28 effetti e 4 basi, da personalizzare: pagine, colori, icone, suoni tuoi',
  'Gioco a turni, anche con voto segreto, e lobby con classifica in tempo reale',
  'Quattro temi, funziona senza rete, niente account: i dati restano sul dispositivo',
  'App Android con le stesse funzioni del sito'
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
  }
};
