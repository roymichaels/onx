// src/components/trending-blogs.component.jsx
import { Link } from 'react-router-dom';

export const TrendingBlogs = ({ blogs }) => (
  <div>
    <h1 className="font-medium text-xl mb-8 flex items-center gap-2">
      Trending <i className="fi fi-rr-arrow-trend-up"></i>
    </h1>
    {blogs.length === 0 ? (
      <p className="text-gray-500">No trending blogs yet.</p>
    ) : (
      blogs.map((blog) => (
        <Link
          to={`/blog/${blog.blog_id}`}
          key={blog.blog_id}
          className="block mb-4 hover:bg-gray-50 rounded-lg p-2 transition"
        >
          <div className="flex items-center gap-3">
            <img
              src={blog.banner || '/default-avatar.png'}
              alt={blog.title}
              className="w-12 h-12 object-cover rounded-md border border-gray-200"
            />
            <div>
              <div className="font-semibold text-sm line-clamp-1">
                {blog.title}
              </div>
              <div className="text-xs text-gray-500">
                {blog.activity?.total_likes || 0} likes
              </div>
            </div>
          </div>
        </Link>
      ))
    )}
  </div>
);
