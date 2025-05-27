// ✅ Updated Gun.js utility with real category removal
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

export const addCategoryToUser = (pub, category) => {
  const clean = (category || '').trim().toLowerCase();
  if (!clean) return;
  gun.get(`user/${pub}/categories`).get(clean).put(true);
};

export const removeCategoryFromUser = (pub, category) => {
  const clean = (category || '').trim().toLowerCase();
  if (!clean || !pub) return;

  const ref = gun.get(`user/${pub}/categories`).get(clean);

  // Overwrite with false, then remove
  ref.put(false); // Gun ignores null but accepts false as a deletion flag

  // Optional: Clear after delay
  setTimeout(() => {
    ref.put(null); // Attempt full removal
  }, 500);
};

export const fetchUserCategories = (pub, callback) => {
  const ref = gun.get(`user/${pub}/categories`);
  const categories = [];
  ref.map().once((val, key) => {
    if (val === true) categories.push(key);
  });
  setTimeout(() => callback(categories), 250);
};

export const fetchAllUserCategories = async (callback) => {
  const categories = new Set();
  gun
    .get('user')
    .map()
    .once((userNode, pub) => {
      if (!pub || typeof pub !== 'string') return;
      gun
        .get(`user/${pub}/categories`)
        .map()
        .once((val, key) => {
          if (val && key && typeof key === 'string') {
            categories.add(key.trim().toLowerCase());
          }
        });
    });
  setTimeout(() => callback(Array.from(categories)), 500);
};

// Blog fetchers remain the same
export const fetchBlogsByCategory = (categoryKey, callback) => {
  const normalizedCategory = (categoryKey || '').trim().toLowerCase();
  gun
    .get('blog')
    .map()
    .once(async (blog, key) => {
      if (!blog || typeof blog !== 'object' || !blog.blog_id) return;
      const blogCategory = (blog.category || '').trim().toLowerCase();
      if (blogCategory !== normalizedCategory) return;
      const fullBlog = { ...blog };
      const tagsArr = [];
      await new Promise((resolve) => {
        gun
          .get(`blog/${blog.blog_id}`)
          .get('tags')
          .map()
          .once((tag) => {
            if (tag && !tagsArr.includes(tag)) tagsArr.push(tag);
          });
        setTimeout(resolve, 100);
      });
      fullBlog.tags = tagsArr;
      const authorRef = gun.get(`blog/${blog.blog_id}`).get('author');
      await new Promise((resolve) => {
        authorRef.once((author) => {
          if (!author) return resolve();
          const pub = author['#']?.split('/')[1];
          if (!pub) return resolve();
          gun
            .get(`user/${pub}`)
            .get('alias')
            .once((alias) => {
              if (alias) fullBlog.authorUsername = alias;
            });
          gun
            .get(`user/${pub}`)
            .get('profile_img')
            .once((img) => {
              if (img) fullBlog.authorProfileImg = img;
              resolve();
            });
        });
      });
      callback(fullBlog);
    });
};

export const fetchBlogsByUser = (alias, callback) => {
  gun.get(`~@${alias}`).once((node) => {
    const pubKey = Object.keys(node).find((key) => key.startsWith('~'));
    if (!pubKey) return;
    const cleanPub = pubKey.slice(1);
    gun
      .get(`user/${cleanPub}`)
      .get('posts')
      .map()
      .once(async (data) => {
        if (!data || !data.blog_id) return;
        let tagsArr = [];
        await new Promise((resolve) => {
          gun
            .get(`blog/${data.blog_id}`)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && !tagsArr.includes(tag)) tagsArr.push(tag);
            });
          setTimeout(resolve, 100);
        });
        callback({ ...data, tags: tagsArr });
      });
  });
};
