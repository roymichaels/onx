import { gun } from './gun';

const postCache = new Map();

export function fetchPost(postId, callback) {
  if (!postId || typeof postId !== 'string') {
    return callback(null);
  }
  if (postCache.has(postId)) {
    return callback(postCache.get(postId));
  }

  gun.get(`post/${postId}`).once((data) => {
    if (!data || typeof data !== 'object' || !data.post_id) {
      return callback(null);
    }

    // Extract a single bannerUrl:
    let bannerUrl = '';
    if (Array.isArray(data.banner) && data.banner.length) {
      const first = data.banner[0];
      bannerUrl = typeof first === 'string' ? first : first.url || '';
    } else if (typeof data.banner === 'string') {
      // maybe JSON-encoded array?
      try {
        const arr = JSON.parse(data.banner);
        if (Array.isArray(arr) && arr.length) {
          const f = arr[0];
          bannerUrl = typeof f === 'string' ? f : f.url || '';
        } else {
          bannerUrl = data.banner;
        }
      } catch {
        bannerUrl = data.banner;
      }
    }

    const full = {
      ...data,
      bannerUrl,
      title: data.title || '',
      caption: data.caption || '',
      category: data.category || '',
      strainType: data.strainType || '',
      authorPub: data.authorPub,
      authorUsername: data.authorUsername || 'Anonymous',
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: data.updatedAt || new Date().toISOString(),
      post_id: postId,
    };

    postCache.set(postId, full);
    callback(full);
  });
}
