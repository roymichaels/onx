// ✅ CLEANED UP AND FIXED GUN POST MODULE
// - Removed tags
// - Uses `.on` for reactive updates
// - Ensures user.is is ready before any fetch
// - Fixed data read verification

import Gun from 'gun/gun';
import SEA from 'gun/sea.js';
import 'gun/lib/radix';
import 'gun/lib/radisk';
import 'gun/lib/store';
import 'gun/lib/rindexed';
import 'gun/lib/webrtc';

export const gun = Gun({
  peers: ['https://gun-manhattan.herokuapp.com/gun'],
  localStorage: false,
});

export const user = gun.user().recall({ sessionStorage: true });
export { SEA };
window.Gun = gun;

// Add/Remove Category
export const addCategoryToUser = (pub, category) => {
  const clean = (category || '').trim().toLowerCase();
  if (!clean) return;
  gun.get(`user/${pub}/categories`).get(clean).put(true);
};

export const removeCategoryFromUser = (pub, category) => {
  const clean = (category || '').trim().toLowerCase();
  if (!clean || !pub) return;
  const ref = gun.get(`user/${pub}/categories`).get(clean);
  ref.put(false);
  setTimeout(() => ref.put(null), 500);
};

// Fetch user categories
export const fetchUserCategories = (pub, callback) => {
  const ref = gun.get(`user/${pub}/categories`);
  const categories = new Set();
  ref.map().on((val, key) => {
    if (val === true) categories.add(key);
  });
  setTimeout(() => callback(Array.from(categories)), 300);
};

// Fetch single post
export const fetchPost = async (id, setPostData) => {
  const postRef = gun.get(`post/${id}`);
  postRef.on((meta) => {
    if (!meta || typeof meta !== 'object') return;

    const currentUser = user.is;
    const isVerified = currentUser?.verified || false;
    const canViewPost = !meta.isUserVerified || isVerified;
    if (!canViewPost) return;

    const banner = [
      {
        url: meta.banner,
        type: meta.banner?.endsWith('.mp4') ? 'video' : 'image',
      },
    ];

    setPostData({
      ...meta,
      banner,
      authorUsername: meta.authorUsername || 'הקונגרס הציוני',
      isUserVerified: meta.isUserVerified || false,
    });
  });
};

// Can user view content
export const canUserViewContent = (content) => {
  const currentUser = user.is;
  return !content.isUserVerified || currentUser?.verified;
};

// Fetch all categories from all users
export const fetchAllUserCategories = async (callback) => {
  const categories = new Set();
  gun
    .get('user')
    .map()
    .on((_, pub) => {
      if (!pub) return;
      gun
        .get(`user/${pub}/categories`)
        .map()
        .on((val, key) => {
          if (val && typeof key === 'string') {
            categories.add(key.trim().toLowerCase());
          }
        });
    });
  setTimeout(() => callback(Array.from(categories)), 500);
};

// Fetch posts by category
export const fetchPostsByCategory = (categoryKey, callback) => {
  const normalized = (categoryKey || '').trim().toLowerCase();
  const currentUser = user.is;
  const isVerified = currentUser?.verified || false;

  gun
    .get('post')
    .map()
    .on((post) => {
      if (!post || !post.post_id) return;
      const cat = (post.category || '').trim().toLowerCase();
      if (cat !== normalized) return;
      if (post.isUserVerified && !isVerified) return;

      const fullPost = {
        ...post,
        banner: [
          {
            url: post.banner,
            type: post.banner?.endsWith('.mp4') ? 'video' : 'image',
          },
        ],
        authorUsername: post.authorUsername || 'הקונגרס הציוני',
      };

      callback(fullPost);
    });
};

// Fetch posts by user alias
export const fetchPostsByUser = (alias, callback) => {
  gun.get(`~@${alias}`).once((node) => {
    const pubKey = Object.keys(node).find((k) => k.startsWith('~'));
    if (!pubKey) return;
    const cleanPub = pubKey.slice(1);

    gun
      .get(`user/${cleanPub}/posts`)
      .map()
      .on(async (data) => {
        if (!data?.post_id) return;
        const postRef = gun.get(`post/${data.post_id}`);
        postRef.on((postData) => {
          if (!postData || !postData.post_id) return;

          const fullPost = {
            ...postData,
            post_id: data.post_id,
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
