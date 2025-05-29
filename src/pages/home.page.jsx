import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useState, useEffect, useContext } from 'react';
import { fetchBlogsByUser, gun, user } from '../common/gun';
import { UserContext } from '../App';
import { toast } from 'react-hot-toast';
import Stories from '../components/StoriesComponent';
import CategorySelector from '../components/CategorySelector';

const normalized = (str) => (str || '').trim().toLowerCase();

const formatRelativeTime = (dateString) => {
  const now = new Date();
  const date = new Date(dateString);
  const diff = (now - date) / 1000;

  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;

  return date.toLocaleDateString();
};

const HomePage = () => {
  const [blogs, setBlogs] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [categories, setCategories] = useState([
    {
      key: 'all',
      name: 'All',
      imageUrl: '../imgs/logo.png',
    },
  ]);

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim().toLowerCase());

  const { userAuth } = useContext(UserContext);

  useEffect(() => {
    gun
      .user()
      .get('alias')
      .once((alias) => {
        if (!alias) return;
        const normalizedAlias = alias.toLowerCase();
        setIsAdmin(ADMIN_USERNAMES.includes(normalizedAlias));
      });
  }, []);

  useEffect(() => {
    fetchBlogsByUser('thecongress', (blog) => {
      setBlogs((prev) => {
        const exists = prev.some((b) => b.blog_id === blog.blog_id);
        return exists ? prev : [...prev, blog];
      });
    });
  }, []);

  useEffect(() => {
    gun
      .get('categories')
      .map()
      .once((category) => {
        if (category) {
          setCategories((prev) => {
            const exists = prev.some((cat) => cat.key === category.key);
            return exists ? prev : [...prev, category];
          });
        }
      });
  }, []);

  const filteredBlogs = [
    ...(selectedCategory && selectedCategory !== 'all'
      ? blogs.filter(
          (blog) => normalized(blog.category) === normalized(selectedCategory)
        )
      : blogs),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); // newest first

  const handleDelete = async (blog_id) => {
    if (!user.is?.pub) return alert('Not authenticated');
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    const blogRef = gun.get(`blog/${blog_id}`);
    const userPostsRef = gun.get(`user/${user.is.pub}/posts`);

    userPostsRef.map().once((data, key) => {
      if (data?.blog_id === blog_id) {
        userPostsRef.get(key).put(null);
      }
    });

    blogRef
      .get('blocks')
      .map()
      .once((_, key) => blogRef.get('blocks').get(key).put(null));
    blogRef
      .get('tags')
      .map()
      .once((_, key) => blogRef.get('tags').get(key).put(null));
    blogRef.get('author').put(null);
    blogRef.put(null);

    setBlogs((prev) => prev.filter((b) => b.blog_id !== blog_id));
    toast.success('Post deleted');
  };

  return (
    <AnimationWrapper>
      <section className="h-container flex flex-col items-center gap-10">
        <div className="flex gap-6 overflow-x-auto py-4 px-2 w-full">
          <Stories isAdmin={isAdmin} />
        </div>

        <h2 className="text-2xl font-semibold -mb-4 mt-2 px-2 w-full">
          Categories
        </h2>
        <CategorySelector
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          categories={categories}
          isAdmin={isAdmin}
        />

        <div className="w-full flex flex-col gap-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBlogs.length === 0 ? (
              <p className="text-gray-500 text-center col-span-full">
                No posts yet.
              </p>
            ) : (
              filteredBlogs.map((blog) => (
                <div
                  key={blog.blog_id}
                  className="relative bg-white shadow-md rounded-lg overflow-hidden hover:shadow-lg transition-all"
                >
                  <Link to={`/blog/${blog.blog_id}`}>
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

                    <div className="p-4 flex flex-col gap-1">
                      {/* Category */}
                      {blog.category && (
                        <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
                          {blog.category}
                        </span>
                      )}

                      {/* Title */}
                      <h2 className="text-lg font-semibold leading-tight line-clamp-2">
                        {blog.title}
                      </h2>

                      {/* Description */}
                      {blog.des && (
                        <p className="text-gray-600 text-sm line-clamp-3">
                          {blog.des}
                        </p>
                      )}

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1 mt-1 text-xs text-gray-500">
                        {Array.isArray(blog.tags) &&
                          blog.tags.map((tag, i) => (
                            <span
                              key={i}
                              className="bg-gray-100 px-2 py-1 rounded-full text-gray-700"
                            >
                              #{tag}
                            </span>
                          ))}
                      </div>

                      {/* Relative Time */}
                      <p className="text-xs text-gray-400 mt-2">
                        {formatRelativeTime(blog.createdAt)}
                      </p>
                    </div>
                  </Link>

                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(blog.blog_id)}
                      className="absolute top-2 right-2 text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
                    >
                      <i className="fi fi-rr-trash font-bold "></i>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </AnimationWrapper>
  );
};

export default HomePage;
