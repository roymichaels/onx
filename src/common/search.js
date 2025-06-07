import { gun } from './gun';
import { createFuse, searchWithFuse } from './fuseHelpers';

export const searchPosts = async (query) => {
  return new Promise((resolve) => {
    const posts = [];

    gun
      .get('feedposts')
      .map()
      .once((post) => {
        if (!post || !post.title) return;
        posts.push(post);
      });

    setTimeout(() => {
      const fuse = createFuse(posts);
      const results = searchWithFuse(fuse, query);
      resolve(results);
    }, 500);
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
