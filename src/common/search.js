import { gun } from './gun';
import { createFuse, searchWithFuse } from './fuseHelpers';

export const searchPosts = async (query) => {
  return new Promise((resolve) => {
    const posts = [];
    const promises = [];

    gun
      .get('feedposts')
      .map()
      .once((data) => {
        if (!data?.post_id) return;

        const promise = new Promise((res) => {
          gun.get(`post/${data.post_id}`).once((post) => {
            if (post?.title) {
              // Normalize the category into a string key
              const categoryKey =
                typeof post.category === 'string'
                  ? post.category
                  : post.category?.key || '';

              posts.push({
                ...post,
                post_id: data.post_id,
                category: categoryKey, // force string
              });
            }
            res(); // finish
          });
        });

        promises.push(promise);
      });

    setTimeout(() => {
      Promise.all(promises).then(() => {
        const fuse = createFuse(posts);
        const results = searchWithFuse(fuse, query);
        resolve(results);
      });
    }, 700);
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
