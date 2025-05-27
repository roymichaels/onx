import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useState, useEffect, useContext } from 'react';
import { fetchBlogsByUser, fetchBlogsByCategory } from '../common/gun';
import { UserContext } from '../App';
import { AdminContext } from '../common/AdminContext';
import { TrendingBlogs } from '../components/trending-blogs.component';
import googleImage from '../imgs/google.png'; // Import the image
import StoriesComponent from '../components/StoriesComponent'; // Import the Stories component

const normalized = (str) => (str || '').trim().toLowerCase();

const HomePage = () => {
  const trendingSort = (a, b) => {
    const likesA = a.activity?.total_likes || 0;
    const likesB = b.activity?.total_likes || 0;
    if (likesB !== likesA) return likesB - likesA;
    return new Date(b.createdAt) - new Date(a.createdAt);
  };

  const [blogs, setBlogs] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const { userAuth } = useContext(UserContext);
  const { isAdmin } = useContext(AdminContext); // Check if the user is an admin

  // Hardcoded categories
  const categories = [
    'All 🏠 הכל',
    'Imported 🌍 מיובא',
    'Top Shelf 🌟 מדף עליון',
    'Top Smalls 💎 קטנים טופ',
    'Boutique Smalls 🏷️ קטנים בוטיק',
    'Bits Premium ✨ ביטס פרימיום',
    'Greenhouse Premium 🌱 חממה פרימיום',
    'Budget Friendly 💰 ידידותי לתקציב',
    'Hash 🍫 חשישים ',
    'Dabs 🍯 דאבים ',
    'Vapes 💨 אידוי',
    'Oils 🧴 שמני ״בליעה״',
    'Edibles 🍬 אכילים',
  ];

  useEffect(() => {
    console.log('Fetching blogs for category:', selectedCategory || 'All');
    setBlogs([]);
    const fetchFunc = selectedCategory
      ? fetchBlogsByCategory
      : fetchBlogsByUser;
    fetchFunc(selectedCategory || 'All', (blog) => {
      setBlogs((prev) => {
        const seen = new Set(prev.map((b) => b.blog_id));
        if (seen.has(blog.blog_id)) return prev;
        return [...prev, blog];
      });
    });
  }, [selectedCategory]);

  const filteredBlogs = selectedCategory
    ? blogs.filter(
        (blog) => normalized(blog.category) === normalized(selectedCategory)
      )
    : blogs;

  const trendingBlogs = filteredBlogs.slice().sort(trendingSort).slice(0, 5);

  return (
    <AnimationWrapper>
      <section className="h-container flex flex-col items-center gap-10">
        {/* Admin Options */}
        {isAdmin && (
          <div className="w-full flex justify-end px-4">
            <Link
              to="/editor"
              className="btn-dark px-4 py-2 rounded-full text-sm"
            >
              Add New Post
            </Link>
          </div>
        )}
        {/* Instagram-Style Stories Component */}
        <div className="w-full px-4">
          <StoriesComponent />
        </div>
        {/* Instagram-Style Category Tabs */}
        <div className="flex gap-6 overflow-x-auto py-4 px-2 w-full">
          {categories.map((category, index) => (
            <div
              key={index}
              className="flex flex-col items-center cursor-pointer"
              onClick={() =>
                setSelectedCategory(category === 'All' ? '' : category)
              }
            >
              <div
                className={`w-16 h-16 rounded-lg border-4 ${
                  selectedCategory === category
                    ? 'border-blue-500'
                    : 'border-gray-300'
                } overflow-hidden`}
              >
                <img
                  src={googleImage}
                  alt={category}
                  className="w-full h-full object-cover"
                />
              </div>
              <p
                className={`text-sm mt-2 ${
                  selectedCategory === category
                    ? 'text-blue-500 font-semibold'
                    : 'text-gray-700'
                } text-center`}
              >
                {category.split('–')[0].trim()}{' '}
                {/* Display only the emoji and title */}
              </p>
            </div>
          ))}
        </div>

        {/* Main Content */}
        <div className="w-full flex flex-col gap-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBlogs.length === 0 ? (
              <p className="text-gray-500 text-center col-span-full">
                No blogs yet.
              </p>
            ) : (
              filteredBlogs.sort(trendingSort).map((blog) => (
                <Link
                  key={blog.blog_id}
                  to={`/blog/${blog.blog_id}`}
                  className="block bg-black shadow-md rounded-lg overflow-hidden hover:shadow-lg transition-all"
                >
                  <div className="relative w-full h-48 bg-gray-200">
                    {blog.banner ? (
                      <img
                        src={
                          Array.isArray(blog.banner)
                            ? blog.banner[0]?.url || blog.banner[0]
                            : blog.banner?.url || blog.banner
                        }
                        alt={blog.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <span>No Banner</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h2 className="text-lg font-semibold mb-2 line-clamp-2">
                      {blog.title}
                    </h2>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {blog.des}
                    </p>
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <i className="fi fi-rr-heart"></i>{' '}
                      {blog.activity?.total_likes || 0}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Trending Section */}
          <div className="w-full">
            <h1 className="font-medium text-xl mb-4">Trending Blogs</h1>
            <div className="flex gap-4 overflow-x-auto">
              {trendingBlogs.map((blog) => (
                <Link
                  key={blog.blog_id}
                  to={`/blog/${blog.blog_id}`}
                  className="block bg-black shadow-md rounded-lg overflow-hidden hover:shadow-lg transition-all w-64 flex-shrink-0"
                >
                  <div className="relative w-full h-32 bg-gray-200">
                    {blog.banner ? (
                      <img
                        src={
                          Array.isArray(blog.banner)
                            ? blog.banner[0]?.url || blog.banner[0]
                            : blog.banner?.url || blog.banner
                        }
                        alt={blog.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        <span>No Banner</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h2 className="text-sm font-semibold mb-1 line-clamp-2">
                      {blog.title}
                    </h2>
                    <div className="flex items-center gap-2 text-gray-500 text-xs">
                      <i className="fi fi-rr-heart"></i>{' '}
                      {blog.activity?.total_likes || 0}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </AnimationWrapper>
  );
};

export default HomePage;
