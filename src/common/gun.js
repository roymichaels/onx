// src/common/gun.js
import Gun from 'gun';
import 'gun/sea';
import 'gun/axe';

// 1. Initialize Gun with multiple peers
const gun = Gun({
  peers: [
    'http://localhost:8765/gun',
    'https://gun-manhattan.herokuapp.com/gun',
  ],
  axe: false,
});

// 2. Persistent Gun user (recall from localStorage to fix session issues)
const user = gun.user().recall({ localStorage: true });
gun.get('catalogDisplay').get('enabledCategories'); // value = array of category keys

// 3. Handle on-auth
gun.on('auth', async () => {
  const alias = await user.get('alias');
  console.log(`✅ Signed in as: ${alias}`);
});

export { gun, user };

// Make globally accessible for debug
window.gun = gun;
window.user = user;
window.Gun = Gun;

// 🧠 Caches
const postCache = new Map();
const userCache = new Map();

export const mapAliasToPub = (alias, pub) => {
  if (!alias || !pub) return;
  gun.get(`~@${alias}`).put(`~${pub}`);
};

export const addCategoryToUser = (pub, category) => {
  const clean = (category || '').trim().toLowerCase();
  if (!clean) return;
  gun.get('categories').get(clean).put(true);
};

export const removeCategoryFromUser = (pub, category) => {
  const clean = (category || '').trim().toLowerCase();
  const ref = gun.get('categories').get(clean);
  ref.put(false);
  setTimeout(() => ref.put(null), 500);
};

export const fetchUserCategories = (pub, callback) => {
  const ref = gun.get('categories');
  const categories = new Set();
  ref.map().on((val, key) => {
    if (val === true) categories.add(key);
  });
  setTimeout(() => callback(Array.from(categories)), 300);
};

export const fetchPost = async (id, setPostData) => {
  if (postCache.has(id)) {
    setPostData(postCache.get(id));
    return;
  }

  gun.get(`post/${id}`).once((meta) => {
    if (!meta || typeof meta !== 'object') return;

    const banner = [
      {
        url: meta.banner,
        type: meta.banner?.endsWith('.mp4') ? 'video' : 'image',
      },
    ];

    const fullPost = {
      ...meta,
      banner,
      authorUsername: meta.authorUsername || 'הקונגרס הציוני',
      isUserVerified: meta.isUserVerified || false,
    };

    postCache.set(id, fullPost);
    setPostData(fullPost);
  });
};

export const canUserViewContent = (content) => {
  const currentUser = user.is;
  return !content.isUserVerified || currentUser?.verified;
};

export const fetchPostsByUser = (alias, callback) => {
  gun.get(`~@${alias}`).once((node) => {
    const pubKey = Object.keys(node).find((k) => k.startsWith('~'));
    if (!pubKey) return;

    const cleanPub = pubKey.slice(1);
    gun
      .get(`user/${cleanPub}/posts`)
      .map()
      .on((data) => {
        if (!data?.post_id) return;
        const postId = data.post_id;

        gun.get(`post/${postId}`).once((postData) => {
          if (!postData || !postData.post_id) return;

          const fullPost = {
            ...postData,
            post_id: postId,
            banner: [
              {
                url: postData.banner,
                type: postData.banner?.endsWith('.mp4') ? 'video' : 'image',
              },
            ],
            title: postData.title || '',
            caption: postData.caption || '',
            category: postData.category || '',
            strainType: postData.strainType || '',
            authorUsername: postData.authorUsername || 'הקונגרס הציוני',
            createdAt: postData.createdAt || new Date().toISOString(),
          };

          callback(fullPost);
        });
      });
  });
};

export const clearGunCache = () => {
  postCache.clear();
  userCache.clear();
  sessionStorage.clear();
  localStorage.clear();
};
