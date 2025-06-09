// src/common/user.js
import { gun, user } from './gun';

export const createUser = (alias, pass, callback) => {
  user.create(alias, pass, (res) => {
    if (res.err) return callback(res.err);
    loginUser(alias, pass, callback);
  });
};

export const loginUser = (alias, pass, callback) => {
  user.auth(alias, pass, (res) => {
    if (res.err) return callback(res.err);

    const pub = user.is?.pub;
    if (!pub) return callback('Missing public key');

    user.recall({ localStorage: true });
    user.get('alias').put(alias);

    // Ensure profile exists
    const profileRef = gun.get('user').get(pub).get('profile');
    profileRef.once((existing) => {
      if (!existing) {
        profileRef.put({
          username: alias,
          createdAt: new Date().toISOString(),
          role: 'user',
          isVerified: false,
          avatar: '',
          bio: '',
          orders: {},
        });
      }
    });

    // **Index this user for global listing**
    gun.get('users').get(pub).put(true);

    // Save session locally
    const session = { username: alias, access_token: pub };
    localStorage.setItem('user', JSON.stringify(session));

    callback(null, user);
  });
};

export const logoutUser = () => {
  user.leave();
  localStorage.removeItem('user');
  window.location.href = '/signin';
};
