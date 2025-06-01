import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useState, useEffect, useContext } from 'react';
import { gun, user } from '../common/gun';
import { UserContext } from '../App';
import { toast } from 'react-hot-toast';
import Stories from '../components/StoriesComponent';
import CategorySelector from '../components/CategorySelector';
import BlogEditModal from '../components/BlogEditModal';
import { Menu } from '@headlessui/react';
import { useAdmin } from '../contexts/AdminContext';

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
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [pricing, setPricing] = useState([]);
  const { isAdmin } = useAdmin();

  const { userAuth } = useContext(UserContext);

  const [editBlog, setEditBlog] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([
    {
      key: 'all',
      name: 'All',
      imageUrl: '../imgs/logo.png',
    },
  ]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newBlog, setNewBlog] = useState(null);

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

  // Fetch all blogs from the global "blog" node
  useEffect(() => {
    const loaded = [];
    gun
      .get('feedposts')
      .map()
      .once((feedRef, blog_id) => {
        if (!feedRef || !feedRef.blog_id) return;
        gun.get(`blog/${feedRef.blog_id}`).once((blog) => {
          if (!blog || !blog.blog_id || blog.deleted) return;
          if (!loaded.some((b) => b.blog_id === blog.blog_id)) {
            loaded.push({ ...blog, blog_id: blog.blog_id });
            setBlogs([...loaded]);
          }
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

  // REMOVE: username-based fetching (do not fetch by usernames!)

  const filteredBlogs = [
    ...(selectedCategory && selectedCategory !== 'all'
      ? blogs.filter(
          (blog) => normalized(blog.category) === normalized(selectedCategory)
        )
      : blogs),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handleCreatePost = () => {
    setShowCreateModal(true);
    setNewBlog({
      blog_id: Date.now().toString(),
      title: '',
      banner: '',
      content: {},
      createdAt: new Date().toISOString(),
      tags: [],
      category: '',
      strainType: '',
    });
  };

  return (
    <>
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
                        {blog.category && (
                          <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
                            {blog.category}
                          </span>
                        )}

                        <h2 className="text-lg font-semibold leading-tight line-clamp-2">
                          {blog.title}
                        </h2>

                        {blog.des && (
                          <p className="text-gray-600 text-sm line-clamp-3">
                            {blog.des}
                          </p>
                        )}

                        {blog.strainType && (
                          <p className="text-green-700 text-xs font-semibold mt-1">
                            {blog.strainType.charAt(0).toUpperCase() +
                              blog.strainType.slice(1)}
                          </p>
                        )}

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

                        <div className="flex justify-between items-center mt-2">
                          <p className="text-xs text-gray-400">
                            {formatRelativeTime(blog.createdAt)}
                          </p>

                          {blog.category && (
                            <button
                              title="View Pricing"
                              className="text-green-600 hover:text-green-800 text-lg"
                              onClick={(e) => {
                                e.preventDefault();
                                const categoryObj = categories.find(
                                  (cat) => cat.key === blog.category
                                );
                                if (categoryObj) {
                                  let parsed = [];
                                  try {
                                    parsed =
                                      typeof categoryObj.pricing === 'string'
                                        ? JSON.parse(categoryObj.pricing)
                                        : categoryObj.pricing || [];
                                  } catch (err) {
                                    toast.error('Invalid pricing format');
                                    return;
                                  }

                                  if (parsed.length > 0) {
                                    setPricing(parsed);
                                    setIsPricingOpen(true);
                                  } else {
                                    toast(
                                      'No pricing defined for this category'
                                    );
                                  }
                                }
                              }}
                            >
                              <div
                                className="bg-black rounded-xl m-1 p-1 w-12 h-12 items-center justify-center flex text-white"
                                onClick={() => setIsPricingOpen(true)}
                              >
                                <i className="fi fi-rr-coins text-2xl text-white" />{' '}
                              </div>
                            </button>
                          )}
                        </div>
                      </div>
                    </Link>

                    {isAdmin && (
                      <div className="absolute top-2 right-2 z-10">
                        <Menu
                          as="div"
                          className="relative inline-block text-left"
                        >
                          <Menu.Button className="text-white text-xl">
                            ⋯
                          </Menu.Button>

                          <Menu.Items className="absolute right-0 mt-2 w-28 origin-top-right bg-white border border-gray-200 divide-y divide-gray-100 rounded-md shadow-lg focus:outline-none z-50">
                            <div className="px-1 py-1">
                              <Menu.Item>
                                {({ active }) => (
                                  <button
                                    onClick={() => setEditBlog(blog)}
                                    className={`${
                                      active ? 'bg-gray-100' : ''
                                    } w-full text-left px-3 py-2 text-sm text-gray-700`}
                                  >
                                    ✏️ Edit
                                  </button>
                                )}
                              </Menu.Item>

                              <Menu.Item>
                                {({ active }) => (
                                  <button
                                    onClick={() => handleDelete(blog.blog_id)}
                                    className={`${
                                      active
                                        ? 'bg-red-100 text-red-600'
                                        : 'text-red-500'
                                    } w-full text-left px-3 py-2 text-sm`}
                                  >
                                    ❌ Delete
                                  </button>
                                )}
                              </Menu.Item>
                            </div>
                          </Menu.Items>
                        </Menu>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={handleCreatePost}
              className="items-center flex justify-center"
              title="Create Post"
            >
              <i className="fi fi-rr-file-edit text-2xl"></i>
            </button>
          )}
        </section>
        {(showCreateModal || editBlog) && (
          <BlogEditModal
            blog={editBlog || newBlog}
            onClose={() => {
              setShowCreateModal(false);
              setEditBlog(null);
              setNewBlog(null);
            }}
            onSave={async (blogData) => {
              try {
                const blogRef = gun.get(`blog/${blogData.blog_id}`);
                await blogRef.put({
                  ...blogData,
                  updatedAt: new Date().toISOString(),
                });

                // Update local state
                setBlogs((prev) =>
                  prev.map((b) =>
                    b.blog_id === blogData.blog_id ? blogData : b
                  )
                );

                toast.success(
                  editBlog
                    ? 'Blog updated successfully'
                    : 'Blog created successfully'
                );
                setShowCreateModal(false);
                setEditBlog(null);
                setNewBlog(null);
              } catch (error) {
                console.error('Save error:', error);
                toast.error('Failed to save blog');
              }
            }}
          />
        )}
      </AnimationWrapper>

      <AnimationWrapper>
        {isPricingOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center"
            onClick={() => setIsPricingOpen(false)}
          >
            <div
              className="bg-white rounded-lg max-w-md w-full p-6 shadow-lg relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="absolute top-2 right-2 text-gray-500 hover:text-black"
                onClick={() => setIsPricingOpen(false)}
              >
                <i className="fi fi-rr-cross"></i>
              </button>
              <h3 className="text-lg font-semibold mb-4">Pricing Tiers</h3>
              <ul className="space-y-2">
                {pricing.map((tier, i) => (
                  <li
                    key={i}
                    className="flex justify-between text-sm border-b py-1"
                  >
                    <span>
                      {tier.from}–{tier.to} pcs
                    </span>
                    <span>{tier.price}₪</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </AnimationWrapper>
    </>
  );
};

export default HomePage;
