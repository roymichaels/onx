import { gun } from './gun';
import { fetchPost } from './fetchPost';

export function fetchFeed(onChange) {
  const feed = []; // local cache

  gun
    .get('feedposts')
    .map()
    .on((idx) => {
      if (!idx || !idx.post_id) return;

      // 1. keep the flat index entry
      const existing = feed.find((f) => f.post_id === idx.post_id);

      if (!existing) {
        // 2. fetch the full post details
        fetchPost(idx.post_id, (full) => {
          if (full) {
            feed.push(full);
            onChange(
              [...feed].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            );
          }
        });
      }
    });

  return () => gun.get('feedposts').off();
}
