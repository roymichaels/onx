import { gun } from './gun';
import { createFuse, searchWithFuse } from './fuseHelpers';

export const searchPosts = async (query) => {
  return new Promise((resolve) => {
    const posts = [];

    gun
      .get('feedposts')
      .map()
      .once((data, key) => {
        if (!data?.post_id) return;

        gun.get(`post/${data.post_id}`).once((post) => {
          if (post && post.title) {
            posts.push({ ...post, post_id: data.post_id });
          }
        });
      });

    setTimeout(() => {
      const fuse = createFuse(posts);
      const results = searchWithFuse(fuse, query);
      resolve(results);
    }, 700); // give it more time to load from gun
  });
};

export const fetchParentCategories = async () => {
  return new Promise((resolve) => {
    const categories = [];

    gun
      .get('categories')
      .map()
      .once((cat) => {
        if (cat?.key && cat?.children) {
          categories.push(cat);
        }
      });

    setTimeout(() => {
      resolve(categories);
    }, 300);
  });
};

export const saveParentCategory = (cat) => {
  if (!cat.key || !cat.name) return;
  gun.get('categories').get(cat.key).put(cat);
};
export const getCatalogCategoryKeys = (cb) => {
  gun
    .get('catalogConfig')
    .get('categories')
    .once((raw) => {
      const parsed = raw ? JSON.parse(raw) : [];
      cb(parsed);
    });
};

export const setCatalogCategoryKeys = (keys) => {
  gun.get('catalogConfig').get('categories').put(JSON.stringify(keys));
};
