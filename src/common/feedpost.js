import { gun, user } from './gun';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';

export const getCategoryByKey = (key) => {
  return new Promise((resolve) => {
    if (!key) return resolve(null);
    gun.get('categories').get(key).once(resolve);
  });
};

export const useLikes = (postId) => {
  const pub = user?.is?.pub;
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);

  useEffect(() => {
    if (!postId || !pub) return;

    const postLikesRef = gun.get(`post/${postId}/likes`);

    postLikesRef.once((data) => {
      if (!data) postLikesRef.put({});
    });

    postLikesRef.map().on((val, key) => {
      if (typeof val === 'boolean') {
        if (key === pub) setLiked(val);
        setLikesCount((prev) => {
          const newCount = val ? prev + 1 : prev - 1;
          return Math.max(0, newCount);
        });
      } else if (val === null) {
        postLikesRef.get(key).put(null);
      }
    });

    return () => postLikesRef.off();
  }, [postId, pub]);

  const toggleLike = () => {
    if (!postId || !pub) return toast.error('⚠️ User not authenticated');

    const likeRef = gun.get(`post/${postId}/likes`).get(pub);

    likeRef.once((val) => {
      const newVal = !val;
      likeRef.put(newVal);
      setLiked(newVal);
      setLikesCount((prev) => prev + (newVal ? 1 : -1));
      toast.success(newVal ? '❤️ Liked the post' : '💔 Unliked the post');
    });
  };

  return { liked, likesCount, toggleLike };
};

export const addShare = (postId) => {
  if (!postId) return toast.error('❌ Missing post ID for share');

  const shareRef = gun.get(`post/${postId}/shares`);
  shareRef.set({
    time: Date.now(),
    by: user?.is?.pub || 'guest',
  });

  navigator.clipboard
    .writeText(`${window.location.origin}/post/${postId}`)
    .then(() => toast.success('🔗 Link copied!'))
    .catch(() => toast.error('⚠️ Failed to copy link'));
};
