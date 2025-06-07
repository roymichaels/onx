import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { useState, useEffect, useContext } from 'react';
import { gun } from '../common/gun';
import { UserContext } from '../App';
import { toast } from 'react-hot-toast';
import Stories from '../components/StoriesComponent';
import CategorySelector from '../components/CategorySelector';
import PostEditModal from '../components/PostEditModal';
import LoadMore from '../components/LoadMore';
import { Menu } from '@headlessui/react';
import { useAdmin } from '../contexts/AdminContext';
import BackToTop from '../components/BackToTop';
import FeedPost from '../components/FeedPost';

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

const FeedPage = () => {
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
    if (!userAuth?.access_token) return;
    const loaded = [];
    const feedRef = gun.get('feedposts');
    const feedListener = feedRef.map().on((data, key) => {
      if (!data || !data.post_id) return;
      gun.get(`post/${data.post_id}`).once((post) => {
        if (!post || post.deleted) return;
        const alreadyExists = loaded.some((p) => p.post_id === post.post_id);
        if (!alreadyExists) {
          loaded.push({ ...post, post_id: data.post_id });
          setposts([...loaded]);
        }
      });
    });
    return () => feedRef.off();
  }, [userAuth]);

  const handleDelete = async (post_id) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      gun.get('feedposts').get(post_id).put(null);
      gun.get(`post/${post_id}`).put(null);
      toast.success('Post deleted');
      setposts((prev) => prev.filter((p) => p.post_id !== post_id));
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };

  const filteredposts =
    selectedCategory && selectedCategory !== 'all'
      ? posts.filter(
          (post) => normalized(post.category) === normalized(selectedCategory)
        )
      : posts;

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

  return (
    <>
      <AnimationWrapper>
        <section className="h-container flex flex-col items-center gap-10">
          <div className="flex gap-6 overflow-x-auto py-4 px-2 w-full">
            <Stories isAdmin={isAdmin} />
          </div>

          {filteredposts.length === 0 ? (
            <p className="text-gray-500 text-center col-span-full">
              No posts yet.
            </p>
          ) : (
            <LoadMore
              items={filteredposts.sort(
                (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
              )}
              itemsPerPage={10}
              wrapperClassName="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              renderItem={(post) => (
                <FeedPost
                  key={post.post_id}
                  post={post}
                  isAdmin={isAdmin}
                  onEdit={(post) => setEditpost(post)}
                  onDelete={handleDelete}
                />
              )}
            />
          )}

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
            onSave={async (postData) => {
              try {
                const postRef = gun.get(`post/${postData.post_id}`);
                await postRef.put({
                  ...postData,
                  updatedAt: new Date().toISOString(),
                });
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
        <BackToTop />
      </AnimationWrapper>
    </>
  );
};

export default FeedPage;
