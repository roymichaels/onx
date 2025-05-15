// src/common/gun.js
import Gun from 'gun/gun';
import SEA from 'gun/sea.js';
import 'gun/lib/radix';
import 'gun/lib/radisk';
import 'gun/lib/store';
import 'gun/lib/rindexed';
import 'gun/lib/webrtc';
import 'gun/nts';

export const gun = Gun({
  peers: ['https://gun-manhattan.herokuapp.com/gun'], // ✅ stable fallback peer
  localStorage: false,
});

export const user = gun.user().recall({ sessionStorage: true });
export { SEA };

window.Gun = gun;
// src/common/gun.js
// src/common/gun.js

export const fetchBlogsByUser = (alias, callback) => {
  gun.get(`~@${alias}`).once((node) => {
    const pubKey = Object.keys(node).find((key) => key.startsWith('~'));
    if (!pubKey) return;

    const cleanPub = pubKey.slice(1);
    gun
      .get(`user/${cleanPub}`)
      .get('posts')
      .map()
      .once(async (data, key) => {
        if (!data || !data.blog_id) return;

        // ------ Fetch tags as array ------
        let tagsArr = [];
        await new Promise((resolve) => {
          gun
            .get(`blog/${data.blog_id}`)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && !tagsArr.includes(tag)) tagsArr.push(tag);
            });
          // Give GUN a bit of time to collect tags
          setTimeout(resolve, 100); // 100ms is usually enough
        });

        // ------ Return blog with tags array ------
        callback({ ...data, tags: tagsArr });
      });
  });
};
