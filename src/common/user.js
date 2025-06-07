// src/common/user.js
import { gun, user } from './gun';

export const createUser = (alias, pass, callback) => {
  user.create(alias, pass, (res) => {
    if (res.err) return callback(res.err);
    loginUser(alias, pass, callback); // auto-login
  });
};

export const loginUser = (alias, pass, callback) => {
  user.auth(alias, pass, async (res) => {
    if (res.err) return callback(res.err);

    const pub = user.is?.pub;
    if (!pub) return callback('Missing public key');

    user.recall({ localStorage: true }); // Persist session

    user.get('alias').put(alias); // Set alias explicitly

    // Setup profile if it doesn’t exist yet
    const profileRef = gun.get('user').get(pub).get('profile');
    profileRef.once((existing) => {
      if (!existing) {
        profileRef.put({
          username: alias,
          createdAt: new Date().toISOString(),
          isVerified: false,
          isSuperAdmin: false,
          role: 'user',
          avatar: '',
          bio: '',
          orders: {},
        });
      }
    });

    // Save session locally for App.jsx
    const session = {
      username: alias,
      access_token: pub,
      profile_img: '',
    };
    localStorage.setItem('user', JSON.stringify(session));

    callback(null, user);
  });
};

export const logoutUser = () => {
  user.leave();
  localStorage.removeItem('user');
  window.location.href = '/signin';
};
