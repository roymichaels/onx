// src/common/user.js
import { gun, user } from './gun';

export const createUser = (alias, pass, callback) => {
  const username = alias.toLowerCase();

  user.create(username, pass, async (res) => {
    if (res.err) return callback(res.err);
    loginUser(username, pass, callback);
  });
};

export const loginUser = (alias, pass, callback) => {
  user.auth(alias, pass, async (res) => {
    if (res.err) return callback(res.err);

    const pub = user.is?.pub;
    if (!pub) return callback('Missing pub key');

    // Map alias to pub
    gun.get('~@' + alias).put(gun.get('~' + pub));

    const defaultProfile = {
      username: alias,
      createdAt: new Date().toISOString(),
      isVerified: false,
      isSuperAdmin: false,
      role: 'user',
      bio: '',
      avatar: '',
      orders: {}, // ✅ Use object instead of array
    };

    gun.get('user').get(pub).get('profile').put(defaultProfile);
    callback(null, user);
  });
};
