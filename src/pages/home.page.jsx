import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import InPageNavigation from '../components/inpage-navigation.component';
import { useState, useEffect, useContext } from 'react';
import { fetchBlogsByUser } from '../common/gun';
import { UserContext } from '../App';
import { TrendingBlogs } from '../components/trending-blogs.component';

const HomePage = () => {
  const trendingSort = (a, b) => {
    const likesA = a.activity?.total_likes || 0;
    const likesB = b.activity?.total_likes || 0;
    if (likesB !== likesA) return likesB - likesA;
    return new Date(b.createdAt) - new Date(a.createdAt);
  };

  const [blogs, setBlogs] = useState([]);
  const { userAuth } = useContext(UserContext);
  const [selectedCategory, setSelectedCategory] = useState('');

  let categories = [
    'Business',
    'self development',
    'resistance',
    'self soverignity',
    'finance',
  ];

  const uniqueBlogs = [];
  const seen = {};
  for (let blog of blogs) {
    if (blog && blog.blog_id && !seen[blog.blog_id]) {
      uniqueBlogs.push(blog);
      seen[blog.blog_id] = true;
    }
  }

  const username = 'onxofficial';

  useEffect(() => {
    const loadedBlogs = {};
    setBlogs([]); // Reset on mount

    fetchBlogsByUser(username, (blog) => {
      if (!blog || !blog.blog_id || loadedBlogs[blog.blog_id]) {
        return;
      }
      loadedBlogs[blog.blog_id] = true;
      setBlogs((prev) => [...prev, blog]);
    });
  }, [username]);

  const trendingBlogs = uniqueBlogs.slice().sort(trendingSort).slice(0, 5);
  const filteredBlogs = selectedCategory
    ? uniqueBlogs.filter((blog) => blog.category === selectedCategory)
    : uniqueBlogs;

  return (
    <AnimationWrapper>
      <section className="h-container flex justify-center gap-10">
        <div className="w-full">
          <InPageNavigation
            routes={['home', 'trending']}
            defaultHidden={['trending']}
          >
            <AnimationWrapper>
              <div>
                {uniqueBlogs.length === 0 ? (
                  <p>No blogs yet.</p>
                ) : (
                  uniqueBlogs.sort(trendingSort).map((blog) => (
                    <Link
                      key={blog.blog_id}
                      to={`/blog/${blog.blog_id}`}
                      className="block w-full mb-8 border-b border-grey pb-6 transition hover:bg-gray-50 rounded-xl group"
                      style={{ textDecoration: 'none' }}
                    >
                      <div className="flex justify-between items-start gap-6">
                        {/* Left: Blog Content */}
                        <div className="flex-1 min-w-0">
                          {/* Top: Avatar, Username, Date */}
                          <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                            <img
                              src={
                                blog.authorProfileImg || '/default-avatar.png'
                              }
                              alt="Profile"
                              className="w-6 h-6 rounded-full"
                            />
                            <span className="font-semibold">
                              @{blog.authorUsername || 'unknown'}
                            </span>
                            <span className="mx-2">•</span>
                            <span>
                              {new Date(blog.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {/* Blog Title */}
                          <h2 className="text-xl font-semibold group-hover:underline mb-1">
                            {blog.title}
                          </h2>
                          {/* Blog Description */}
                          <p className="text-gray-700 text-base mb-2 line-clamp-2">
                            {blog.des}
                          </p>
                          {/* Tags */}
                          <div className="flex flex-wrap gap-2 mb-3">
                            {Array.isArray(blog.tags) &&
                              blog.tags.length > 0 &&
                              blog.tags.map((tag, i) => (
                                <span
                                  key={`${blog.blog_id}-${tag}-${i}`}
                                  className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-xs font-medium btn-light"
                                >
                                  {tag}
                                </span>
                              ))}
                          </div>
                          {/* Likes */}
                          <div className="flex items-center gap-2 text-gray-500 text-sm">
                            <i className="fi fi-rr-heart"></i>{' '}
                            {blog.activity?.total_likes || 0}
                          </div>
                        </div>
                        {/* Right: Blog Banner */}
                        <div className="w-[100px] h-[100px] flex-shrink-0 rounded-lg bg-gray-200 overflow-hidden border border-gray-200">
                          {blog.banner ? (
                            <img
                              src={blog.banner}
                              alt={blog.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              <span>Blog Banner</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </AnimationWrapper>
            <h1 className="font-medium text-xl">Trending Blogs Here</h1>
          </InPageNavigation>
          {/* Mobile Trending Section */}
          <div className="md:hidden py-8">
            <TrendingBlogs blogs={trendingBlogs} />
          </div>
        </div>

        {/* Desktop Sidebar Trending */}
        <div className="hidden md:block min-w-[320px] max-w-[420px] border-l border-grey pl-8 pt-3">
          <div className="flex flex-col gap-10">
            <h1 className="font-medium text-xl mb-8">
              Stories from all interests
            </h1>

            <p className="text-dark-grey mb-2 mt-9">Category</p>
            <div className="flex gap-3 flex-wrap">
              {categories.map((category, i) => (
                <button
                  className={`tag ${
                    selectedCategory === category
                      ? 'btn-dark bg-twitter'
                      : 'btn-light'
                  }`}
                  key={i}
                  onClick={() =>
                    setSelectedCategory((prev) =>
                      prev === category ? '' : category
                    )
                  }
                >
                  {category}
                </button>
              ))}
            </div>

            <TrendingBlogs blogs={trendingBlogs} />
          </div>
        </div>
      </section>
    </AnimationWrapper>
  );
};

export default HomePage;
