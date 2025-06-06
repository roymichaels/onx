import { gun } from './gun';
import { v4 as uuid } from 'uuid';

const USERS_KEY = 'users';

export const createUserIfNotExists = async (
  uid,
  email,
  displayName = '',
  avatar = ''
) => {
  return new Promise((resolve, reject) => {
    const userRef = gun.get(USERS_KEY).get(uid);

    userRef.once((existing) => {
      if (existing && existing.uid) {
        // User already exists
        resolve(existing);
      } else {
        const newUser = {
          uid,
          email,
          displayName,
          avatar,
          isVerified: false,
          isSuperAdmin: false,
          role: 'user',
          orders: [],
          createdAt: Date.now(),
        };

        userRef.put(newUser, (ack) => {
          if (ack.err) {
            reject(ack.err);
          } else {
            resolve(newUser);
          }
        });
      }
    });
  });
};

export const getUser = (uid) => {
  return new Promise((resolve, reject) => {
    if (!uid) return resolve(null);
    gun
      .get(USERS_KEY)
      .get(uid)
      .once((data) => {
        resolve(data || null);
      });
  });
};

export const updateUserField = (uid, updates = {}) => {
  return new Promise((resolve, reject) => {
    if (!uid || !updates || typeof updates !== 'object')
      return reject('Invalid input');
    gun
      .get(USERS_KEY)
      .get(uid)
      .put(updates, (ack) => {
        if (ack.err) reject(ack.err);
        else resolve(true);
      });
  });
};

export const getAllUsers = () => {
  return new Promise((resolve) => {
    const result = [];
    gun
      .get(USERS_KEY)
      .map()
      .once((user, uid) => {
        if (user && uid && user.uid) result.push({ ...user, uid });
      });

    // Add delay to allow GUN to fetch all
    setTimeout(() => resolve(result), 1000);
  });
};
