// src/common/catalog.js
import { gun } from './gun';

// ✅ Utility: Checks if a value is a valid category object
const isValidCategory = (cat) =>
  cat && typeof cat === 'object' && cat.name && typeof cat.name === 'string';

/**
 * 🔁 Fetch all categories (including parents + children)
 */
export const fetchAllCategories = () => {
  return new Promise((resolve) => {
    const categories = [];

    gun
      .get('categories')
      .map()
      .once((cat, key) => {
        if (!isValidCategory(cat)) return;
        categories.push({ ...cat, key });
      });

    setTimeout(() => resolve(categories), 300);
  });
};

/**
 * 📁 Fetch only parent categories (those that have children)
 */
export const fetchParentCategories = () => {
  return new Promise((resolve) => {
    const parents = [];

    gun
      .get('categories')
      .map()
      .once((cat, key) => {
        if (!isValidCategory(cat)) return;
        if (Array.isArray(cat.children) && cat.children.length > 0) {
          parents.push({ ...cat, key });
        }
      });

    setTimeout(() => resolve(parents), 300);
  });
};

/**
 * 💾 Save or update a category safely
 */
export const saveCategory = (cat) => {
  if (!cat?.key || !cat.name) return;
  gun.get('categories').get(cat.key).put(cat);
};
