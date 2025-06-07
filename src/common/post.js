// src/common/post.js
import { gun } from './gun';

const postCache = new Map();

export const fetchPost = async (postId, callback) => {
  if (!postId || typeof postId !== 'string') return;

  if (postCache.has(postId)) {
    callback(postCache.get(postId));
    return;
  }

  gun.get(`post/${postId}`).once((data) => {
    if (!data || typeof data !== 'object' || !data.title) {
      console.warn('❌ Invalid post object:', data);
      callback(null);
      return;
    }

    const banner = Array.isArray(data.banner)
      ? data.banner
      : [
          {
            url:
              typeof data.banner === 'string'
                ? data.banner
                : data.banner?.url || '',
            type: data.banner?.endsWith('.mp4') ? 'video' : 'image',
          },
        ];

    const fullPost = {
      ...data,
      banner,
      title: data.title || '',
      caption: data.caption || '',
      category: data.category || '',
      strainType: data.strainType || '',
      authorUsername: data.authorUsername || 'הקונגרס הציוני',
      createdAt: data.createdAt || new Date().toISOString(),
      post_id: postId,
    };

    postCache.set(postId, fullPost);
    callback(fullPost);
  });
};
