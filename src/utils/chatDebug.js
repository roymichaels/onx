import { gun } from '../contexts/ChatContext';

/** Log alias + pub for a given pub-key */
export const logIdentity = (pub) => {
  if (!pub) return console.warn('[chat] missing pub key');
  gun
    .user(pub)
    .get('alias')
    .once((a) => {
      console.log('[chat] clicked user →', { pub, alias: a });
    });
};
