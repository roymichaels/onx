// src/components/FeedPostPreview.jsx
import { Link } from 'react-router-dom';

const defaultImage =
  'https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK';

const FeedPostPreview = ({ post, className = '', hideText = false }) => {
  const banner = Array.isArray(post.banner)
    ? post.banner[0]?.url || ''
    : post.banner?.url || post.banner || defaultImage;

  return (
    <Link
      to={`/post/${post.post_id}`}
      className={`rounded-lg overflow-hidden shadow bg-white w-full hover:shadow-md transition ${className}`}
    >
      <div className="aspect-square bg-gray-100">
        <img
          src={banner}
          alt={post.title}
          className="w-full h-full object-cover"
        />
      </div>
      {!hideText && (
        <div className="p-2">
          <p className="text-sm font-semibold line-clamp-2">{post.title}</p>
          {post.caption && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
              {post.caption}
            </p>
          )}
        </div>
      )}
    </Link>
  );
};

export default FeedPostPreview;
