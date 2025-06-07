// src/common/fuse.js
import Fuse from 'fuse.js'; // ✅ This imports the actual Fuse.js library, not your own file.

export const createFuse = (data, options = {}) => {
  const defaultOptions = {
    keys: ['title', 'caption', 'category'],
    includeScore: true,
    threshold: 0.4,
    ignoreLocation: true,
    minMatchCharLength: 2,
  };

  return new Fuse(data, { ...defaultOptions, ...options });
};

export const searchWithFuse = (fuseInstance, query) => {
  if (!query.trim()) return [];
  return fuseInstance.search(query).map((result) => result.item);
};
