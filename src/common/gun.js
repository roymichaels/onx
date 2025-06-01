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
// Full GunDB block fetching logic (safe version for fetchBlog function)

export const fetchBlog = async (id, setBlogData) => {
  const blogRef = gun.get(`blog/${id}`);

  const meta = await new Promise((resolve) => blogRef.once(resolve));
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
    blogRef
      .get('tags')
      .map()
      .once((tag) => {
        if (tag && typeof tag === 'string' && !tags.includes(tag)) {
          tags.push(tag);
        }
      });
    setTimeout(resolve, 200);
  });

  // Return the blog data
  setBlogData({
    ...meta,
    banner,
    tags,
    authorUsername: meta.authorUsername || 'הקונגרס הציוני', // Fallback to default name
    isUserVerified: meta.isUserVerified || false,
  });
};

// Add a helper function to check if user can view content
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

export const fetchBlogsByCategory = (categoryKey, callback) => {
  const normalizedCategory = (categoryKey || '').trim().toLowerCase();
  const currentUser = user.is;
  const isVerified = currentUser?.verified || false;

  gun
    .get('blog')
    .map()
    .once(async (blog, key) => {
      if (!blog || typeof blog !== 'object' || !blog.blog_id) return;

      // Skip if category doesn't match
      const blogCategory = (blog.category || '').trim().toLowerCase();
      if (blogCategory !== normalizedCategory) return;

      // Skip if user can't view this post
      if (blog.isUserVerified && !isVerified) return;

      const fullBlog = {
        ...blog,
        authorUsername: blog.authorUsername || 'הקונגרס הציוני',
        banner: [
          {
            url: blog.banner,
            type: blog.banner?.endsWith('.mp4') ? 'video' : 'image',
          },
        ],
      };

      // Fetch tags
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

        // Fetch complete blog data
        const blogRef = gun.get(`blog/${data.blog_id}`);
        const blogData = await new Promise((resolve) => blogRef.once(resolve));

        if (!blogData) return;

        // Structure the data consistently
        const fullBlog = {
          ...blogData,
          blog_id: data.blog_id,
          banner: Array.isArray(blogData.banner)
            ? blogData.banner
            : [
                {
                  url: blogData.banner,
                  type: blogData.banner?.endsWith('.mp4') ? 'video' : 'image',
                },
              ],
          title: blogData.title || '',
          caption: blogData.caption || '',
          strainType: blogData.strainType || '',
          tags: blogData.tags || [],
          category: blogData.category || '',
          authorUsername: blogData.authorUsername || 'הקונגרס הציוני',
          createdAt: blogData.createdAt || new Date().toISOString(),
        };

        callback(fullBlog);
      });
  });
};
