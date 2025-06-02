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

export const fetchPost = async (id, setPostData) => {
  const postRef = gun.get(`post/${id}`);

  const meta = await new Promise((resolve) => postRef.once(resolve));
  if (!meta || typeof meta !== 'object') return;

  // Check if user is verified or if the post is public
  const currentUser = user.is;
  const isVerified = currentUser?.verified || false;
  const canViewPost = !meta.isUserVerified || isVerified;

  if (!canViewPost) {
    throw new Error('This post is only visible to verified users');
  }

  // Simplify banner structure
  const banner = [
    {
      url: meta.banner,
      type: meta.banner?.endsWith('.mp4') ? 'video' : 'image',
    },
  ];

  // Fetch tags
  const tags = [];
  await new Promise((resolve) => {
    postRef
      .get('tags')
      .map()
      .once((tag) => {
        if (tag && typeof tag === 'string' && !tags.includes(tag)) {
          tags.push(tag);
        }
      });
    setTimeout(resolve, 200);
  });

  // Return the post data
  setPostData({
    ...meta,
    banner,
    tags,
    authorUsername: meta.authorUsername || 'הקונגרס הציוני', // Fallback to default name
    isUserVerified: meta.isUserVerified || false,
  });
};

export const canUserViewContent = (content) => {
  const currentUser = user.is;
  const isVerified = currentUser?.verified || false;
  return !content.isUserVerified || isVerified;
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

export const fetchPostsByCategory = (categoryKey, callback) => {
  const normalizedCategory = (categoryKey || '').trim().toLowerCase();
  const currentUser = user.is;
  const isVerified = currentUser?.verified || false;

  gun
    .get('post')
    .map()
    .once(async (post, key) => {
      if (!post || typeof post !== 'object' || !post.post_id) return;

      // Skip if category doesn't match
      const postCategory = (post.category || '').trim().toLowerCase();
      if (postCategory !== normalizedCategory) return;

      // Skip if user can't view this post
      if (post.isUserVerified && !isVerified) return;

      const fullPost = {
        ...post,
        authorUsername: post.authorUsername || 'הקונגרס הציוני',
        banner: [
          {
            url: post.banner,
            type: post.banner?.endsWith('.mp4') ? 'video' : 'image',
          },
        ],
      };

      // Fetch tags
      const tagsArr = [];
      await new Promise((resolve) => {
        gun
          .get(`post/${post.post_id}`)
          .get('tags')
          .map()
          .once((tag) => {
            if (tag && !tagsArr.includes(tag)) tagsArr.push(tag);
          });
        setTimeout(resolve, 100);
      });

      fullPost.tags = tagsArr;
      callback(fullPost);
    });
};

export const fetchPostsByUser = (alias, callback) => {
  gun.get(`~@${alias}`).once((node) => {
    const pubKey = Object.keys(node).find((key) => key.startsWith('~'));
    if (!pubKey) return;
    const cleanPub = pubKey.slice(1);

    gun
      .get(`user/${cleanPub}`)
      .get('posts')
      .map()
      .once(async (data) => {
        if (!data || !data.post_id) return;

        // Fetch complete post data
        const postRef = gun.get(`post/${data.post_id}`);
        const postData = await new Promise((resolve) => postRef.once(resolve));

        if (!postData) return;

        // Structure the data consistently
        const fullPost = {
          ...postData,
          post_id: data.post_id,
          banner: Array.isArray(postData.banner)
            ? postData.banner
            : [
                {
                  url: postData.banner,
                  type: postData.banner?.endsWith('.mp4') ? 'video' : 'image',
                },
              ],
          title: postData.title || '',
          caption: postData.caption || '',
          strainType: postData.strainType || '',
          tags: postData.tags || [],
          category: postData.category || '',
          authorUsername: postData.authorUsername || 'הקונגרס הציוני',
          createdAt: postData.createdAt || new Date().toISOString(),
        };

        callback(fullPost);
      });
  });
};
