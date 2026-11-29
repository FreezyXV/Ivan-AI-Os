/** Erreur portant un code stable, affichable dans un rapport sans détail réseau brut. */
export class JarvisError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export const fail = code => {
  throw new JarvisError(code);
};

/** Code d'une erreur quelconque, sans jamais exposer un message externe. */
export const codeOf = (error, fallback = 'UNEXPECTED_ERROR') =>
  error instanceof JarvisError ? error.code : fallback;
