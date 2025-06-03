import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useState, useEffect, useContext } from 'react';
import { gun, user } from '../common/gun';
import { UserContext } from '../App';
import { toast } from 'react-hot-toast';
import Stories from '../components/StoriesComponent';
import CategorySelector from '../components/CategorySelector';
import PostEditModal from '../components/PostEditModal';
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

  const [editpost, setEditpost] = useState(null);
  const [posts, setposts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([
    {
      key: 'all',
      name: 'All',
      imageUrl: '../imgs/logo.png',
    },
  ]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newpost, setNewpost] = useState(null);

  useEffect(() => {
    if (!user.is) return;

    const loaded = [];
    gun
      .get('feedposts')
      .map()
      .on((data, key) => {
        if (!data || !data.post_id) return;
        gun.get(`post/${data.post_id}`).on((post) => {
          if (!post || !post.post_id || post.deleted) return;
          // Prevent duplicates
          if (!loaded.some((p) => p.post_id === post.post_id)) {
            loaded.push({ ...post, post_id: data.post_id });
            setposts([...loaded]);
          }
        });
      });
  }, [user.is]);

  const handleDelete = async (post_id) => {
    if (!user.is?.pub) return alert('Not authenticated');
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      // Remove from feedposts
      gun.get('feedposts').get(post_id).put(null);

      // Remove from user's posts
      const userPostsRef = gun.get(`user/${user.is.pub}/posts`);
      userPostsRef.map().on((data, key) => {
        if (data?.post_id === post_id) {
          userPostsRef.get(key).put(null);
        }
      });

      // Remove tags and blocks
      const postRef = gun.get(`post/${post_id}`);
      postRef
        .get('blocks')
        .map()
        .on((_, key) => postRef.get('blocks').get(key).put(null));
      postRef
        .get('tags')
        .map()
        .on((_, key) => postRef.get('tags').get(key).put(null));
      postRef.get('author').put(null);

      // Remove the post itself
      postRef.put(null);

      setposts((prev) => prev.filter((b) => b.post_id !== post_id));
      toast.success('Post deleted');
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };
  // REMOVE: username-based fetching (do not fetch by usernames!)

  const filteredposts = [
    ...(selectedCategory && selectedCategory !== 'all'
      ? posts.filter(
          (post) => normalized(post.category) === normalized(selectedCategory)
        )
      : posts),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const handleCreatePost = () => {
    setShowCreateModal(true);
    setNewpost({
      post_id: Date.now().toString(),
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
              {filteredposts.length === 0 ? (
                <p className="text-gray-500 text-center col-span-full">
                  No posts yet.
                </p>
              ) : (
                filteredposts.map((post) => (
                  <div
                    key={post.post_id}
                    className="relative bg-white shadow-md rounded-lg overflow-hidden hover:shadow-lg transition-all"
                  >
                    <Link to={`/post/${post.post_id}`}>
                      <div className="relative w-full h-48 bg-gray-200">
                        {post.banner ? (
                          <img
                            src={
                              Array.isArray(post.banner)
                                ? post.banner[0]?.url || post.banner[0]
                                : post.banner?.url || post.banner
                            }
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <span>No Banner</span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 flex flex-col gap-1">
                        {post.category && (
                          <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
                            {post.category}
                          </span>
                        )}

                        <h2 className="text-lg font-semibold leading-tight line-clamp-2">
                          {post.title}
                        </h2>

                        {post.des && (
                          <p className="text-gray-600 text-sm line-clamp-3">
                            {post.des}
                          </p>
                        )}

                        {post.strainType && (
                          <p className="text-green-700 text-xs font-semibold mt-1">
                            {post.strainType.charAt(0).toUpperCase() +
                              post.strainType.slice(1)}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1 mt-1 text-xs text-gray-500">
                          {Array.isArray(post.tags) &&
                            post.tags.map((tag, i) => (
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
                            {formatRelativeTime(post.createdAt)}
                          </p>

                          {post.category && (
                            <button
                              title="View Pricing"
                              className="text-green-600 hover:text-green-800 text-lg"
                              onClick={(e) => {
                                e.preventDefault();
                                const categoryObj = categories.find(
                                  (cat) => cat.key === post.category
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
                                    onClick={() => setEditpost(post)}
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
                                    onClick={() => handleDelete(post.post_id)}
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
        {(showCreateModal || editpost) && (
          <PostEditModal
            post={editpost || newpost}
            onClose={() => {
              setShowCreateModal(false);
              setEditpost(null);
              setNewpost(null);
            }}
            onSave={async (postData) => {
              try {
                const postRef = gun.get(`post/${postData.post_id}`);
                await postRef.put({
                  ...postData,
                  updatedAt: new Date().toISOString(),
                });

                // Update local state
                setposts((prev) =>
                  prev.map((b) =>
                    b.post_id === postData.post_id ? postData : b
                  )
                );

                toast.success(
                  editpost
                    ? 'post updated successfully'
                    : 'post created successfully'
                );
                setShowCreateModal(false);
                setEditpost(null);
                setNewpost(null);
              } catch (error) {
                console.error('Save error:', error);
                toast.error('Failed to save post');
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
