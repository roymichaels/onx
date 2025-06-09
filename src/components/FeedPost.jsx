import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategoryByKey, useLikes, addShare } from '../common/feedpost';
import { toast } from 'react-hot-toast';
import PostOptions from './PostOptions';

export const DEFAULT_IMAGE =
  'https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK';

export default function FeedPost({ post, onEdit, onDelete, isAdmin = false }) {
  if (!post?.post_id) return null;
  const [cat, setCat] = useState({});
  const { liked, likesCount, toggleLike } = useLikes(post.post_id);
  const navigate = useNavigate();

  useEffect(() => {
    if (post.category) getCategoryByKey(post.category).then(setCat);
  }, [post.category]);

  const go = () => navigate(`/post/${post.post_id}`);
  const share = async () => {
    try {
      await addShare(post.post_id);
      await navigator.clipboard.writeText(
        `${window.location.origin}/post/${post.post_id}`
      );
      toast.success('🔗 Link copied!');
    } catch {
      toast.error('❌ Share failed');
    }
  };

  // single-image banner
  const bannerUrl = post.bannerUrl || DEFAULT_IMAGE;

  return (
    <div className="bg-white rounded-lg shadow mb-6 overflow-hidden">
      {/* header */}
      <div
        onClick={go}
        className="flex items-center gap-3 p-3 border-b cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200">
          <img
            src={cat.imageUrl || DEFAULT_IMAGE}
            alt={cat.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="font-semibold text-sm">{cat.name || 'קטגוריה'}</div>
        {isAdmin && (onEdit || onDelete) && (
          <PostOptions
            onEdit={() => onEdit(post)}
            onDelete={() => onDelete(post.post_id)}
          />
        )}
      </div>

      {/* banner: centered square with max-width */}
      <div onClick={go} className="w-full flex justify-center cursor-pointer">
        <div className="aspect-square w-full max-w-[540px]">
          <img
            src={bannerUrl}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* actions */}
      <div className="flex justify-between items-center p-3">
        <div className="flex gap-4 text-xl">
          <button onClick={toggleLike}>
            <i
              className={`fi ${
                liked ? 'fi-sr-heart text-red-500' : 'fi-rr-heart'
              }`}
            />
          </button>
          <button onClick={share}>
            <i className="fi fi-rr-paper-plane-top" />
          </button>
        </div>
        <div className="text-xs text-gray-500">{likesCount} לייקים</div>
      </div>

      {/* caption */}
      <div onClick={go} className="px-4 pb-4 text-sm cursor-pointer">
        <div className="font-semibold">{post.title}</div>
        {post.caption && (
          <div className="text-gray-600 mt-1">{post.caption}</div>
        )}
      </div>
    </div>
  );
}
