// Le poche cose che servono dappertutto. Le riempie avvio.js, una volta sola.
export const app = {
  /** @type {import('./dati/stato.js').Stato} */ stato: null,
  /** @type {import('./audio/motore.js').Motore} */ motore: null,
  /** @type {() => string} com'è messa la lobby su più telefoni, per il report */ online: () => 'mai usata',
};
