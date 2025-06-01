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
  radisk: false,
  radiskGlobal: false,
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

  ref.put(false); // Mark for deletion
  setTimeout(() => ref.put(null), 500); // Attempt full removal
};

export const fetchUserCategories = (pub, callback) => {
  const ref = gun.get(`user/${pub}/categories`);
  const categories = [];
  ref.map().once((val, key) => {
    if (val === true) categories.push(key);
  });
  setTimeout(() => callback(categories), 250);
};
// Full GunDB block fetching logic (safe version for fetchBlog function)

export const fetchBlog = async (id, setBlogData) => {
  const blogRef = gun.get(`blog/${id}`);

  const meta = await new Promise((resolve) => blogRef.once(resolve));
  if (!meta || typeof meta !== 'object') return;

  const banner = [
    {
      url: meta.banner,
      type: meta.banner?.endsWith('.mp4') ? 'video' : 'image',
    },
  ];

  const tags = [];
  await new Promise((resolve) => {
    blogRef
      .get('tags')
      .map()
      .once((tag) => {
        if (tag && typeof tag === 'string' && !tags.includes(tag))
          tags.push(tag);
      });
    setTimeout(resolve, 200);
  });

  const blocks = [];
  await new Promise((resolve) => {
    blogRef
      .get('blocks')
      .map()
      .once(async (block, key) => {
        if (block && typeof block === 'object') {
          let data = block.data;
          if (data && data['#']) {
            data = await new Promise((r) => gun.get(data['#']).once(r));
          }

          if (block.type === 'image' && data?.file?.['#']) {
            const fileData = await new Promise((r) =>
              gun.get(data.file['#']).once(r)
            );
            data = { ...data, file: fileData };
          }

          blocks.push({
            type: block.type,
            data,
            order: block.order || parseInt(key) || 0,
            key: key?.toString() || '',
          });
        }
      });
    setTimeout(resolve, 500);
  });

  blocks.sort((a, b) => (a.order || 0) - (b.order || 0));

  setBlogData({
    ...meta,
    banner,
    tags,
    blocks,
  });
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
