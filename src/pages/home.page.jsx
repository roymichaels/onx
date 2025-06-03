import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useState, useEffect, useContext } from 'react';
import { gun } from '../common/gun';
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
  const { isAdmin } = useAdmin();
  const { userAuth } = useContext(UserContext);

  const [loadingPosts, setLoadingPosts] = useState(true);
  const [editpost, setEditpost] = useState(null);
  const [posts, setposts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [categories, setCategories] = useState([
    { key: 'all', name: 'All', imageUrl: '../imgs/logo.png' },
  ]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newpost, setNewpost] = useState(null);

  useEffect(() => {
    if (!userAuth) return;

    const loaded = {};
    const feedRef = gun.get('feedposts');

    const listener = feedRef.map().on((data) => {
      if (!data?.post_id) return;
      const postRef = gun.get(`post/${data.post_id}`);

      postRef.on((post) => {
        if (!post || post.deleted) return;

        loaded[post.post_id] = {
          ...post,
          post_id: data.post_id,
        };

        setposts(Object.values(loaded));
        setLoadingPosts(false);
      });
    });

    return () => {
      feedRef.off();
      Object.keys(loaded).forEach((id) => {
        gun.get(`post/${id}`).off();
      });
    };
  }, [userAuth]);

  useEffect(() => {
    const categorySet = new Set();
    gun
      .get('user')
      .map()
      .once((_, pub) => {
        gun
          .get(`user/${pub}/categories`)
          .map()
          .once((val, key) => {
            if (val === true) {
              categorySet.add(key);
              setCategories([
                { key: 'all', name: 'All', imageUrl: '../imgs/logo.png' },
                ...Array.from(categorySet).map((c) => ({
                  key: c,
                  name: c.charAt(0).toUpperCase() + c.slice(1),
                  imageUrl: '../imgs/logo.png',
                })),
              ]);
            }
          });
      });
  }, []);

  const handleDelete = async (post_id) => {
    const confirm = window.confirm('Delete this post?');
    if (!confirm) return;
    gun.get('feedposts').get(post_id).put(null);
    gun.get(`post/${post_id}`).put(null);
    toast.success('Deleted post');
    setposts((prev) => prev.filter((p) => p.post_id !== post_id));
  };

  const handleCreatePost = () => {
    setShowCreateModal(true);
    setNewpost({
      post_id: Date.now().toString(),
      title: '',
      banner: '',
      content: {},
      createdAt: new Date().toISOString(),
      category: '',
      strainType: '',
    });
  };

  const filteredposts =
    selectedCategory && selectedCategory !== 'all'
      ? posts.filter(
          (post) => normalized(post.category) === normalized(selectedCategory)
        )
      : posts;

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
              {loadingPosts ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="animate-pulse bg-gray-100 rounded-lg h-64 w-full"
                  ></div>
                ))
              ) : filteredposts.length === 0 ? (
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
                                ? post.banner[0]?.url
                                : post.banner
                            }
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            No Banner
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex flex-col gap-1">
                        <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
                          {post.category}
                        </span>
                        <h2 className="text-lg font-semibold">{post.title}</h2>
                        <p className="text-sm text-gray-600">{post.caption}</p>
                        <p className="text-xs text-gray-400">
                          {formatRelativeTime(post.createdAt)}
                        </p>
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
              className="items-center flex justify-center mt-4"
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
            onSave={(postData) => {
              // Save to GUN
              gun.get(`post/${postData.post_id}`).put(postData);
              gun
                .get('feedposts')
                .get(postData.post_id)
                .put({ post_id: postData.post_id });

              setposts((prev) => {
                const index = prev.findIndex(
                  (p) => p.post_id === postData.post_id
                );
                if (index !== -1) {
                  const newList = [...prev];
                  newList[index] = postData;
                  return newList;
                } else {
                  return [...prev, postData];
                }
              });

              toast.success('Saved successfully');
              setShowCreateModal(false);
              setEditpost(null);
              setNewpost(null);
            }}
          />
        )}
      </AnimationWrapper>
    </>
  );
};

export default HomePage;
