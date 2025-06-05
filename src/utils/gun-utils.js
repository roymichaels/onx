// gun-utils.js
import { gun } from './gun';

export const loadUserProfile = async (pub, callback) => {
  gun.get(`user/${pub}/profile`).once((data) => {
    if (!data) return callback(null);
    callback({
      username: data.username,
      profile_img: data.profile_img,
      createdAt: data.createdAt,
    });
  });
};
