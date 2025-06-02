// src/components/trending-posts.component.jsx
import { Link } from 'react-router-dom';

export const Trendingposts = ({ posts }) => (
  <div>
    <h1 className="font-medium text-xl mb-8 flex items-center gap-2">
      Trending <i className="fi fi-rr-arrow-trend-up"></i>
    </h1>
    {posts.length === 0 ? (
      <p className="text-gray-500">No trending posts yet.</p>
    ) : (
      posts.map((post) => (
        <Link
          to={`/post/${post.post_id}`}
          key={post.post_id}
          className="block mb-4 hover:bg-gray-50 rounded-lg p-2 transition"
        >
          <div className="flex items-center gap-3">
            <img
              src={post.banner || '/default-avatar.png'}
              alt={post.title}
              className="w-12 h-12 object-cover rounded-md border border-gray-200"
            />
            <div>
              <div className="font-semibold text-sm line-clamp-1">
                {post.title}
              </div>
              <div className="text-xs text-gray-500">
                {post.activity?.total_likes || 0} likes
              </div>
            </div>
          </div>
        </Link>
      ))
    )}
  </div>
);
