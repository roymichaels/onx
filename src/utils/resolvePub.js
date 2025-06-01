import { gun } from '../contexts/ChatContext';

/*  Resolve an alias (~@alias) to its public-key  */
export async function resolvePub(alias) {
  return new Promise((done) => {
    gun.get('~@' + alias).once((node) => {
      if (!node) return done(null);
      const key = Object.keys(node).find((k) => k.startsWith('~'));
      done(key ? key.slice(1) : null);
    });
  });
}
