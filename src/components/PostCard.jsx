import { useEffect, useState, useContext } from 'react';
import { gun, user } from '../common/gun';
import { useParams, useNavigate } from 'react-router-dom';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { Menu } from '@headlessui/react';
import PostEditModal from './PostEditModal';
import { toast } from 'react-hot-toast';
import { fetchPost } from '../common/post';
import FeedPost from './FeedPost';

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

const PostCard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, adminChecked } = useAdmin();
  const { userAuth } = useContext(UserContext);
  const [postData, setpostData] = useState(null);
  const [editpostData, setEditpostData] = useState(null);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [pricing, setPricing] = useState([]);

  const handleDelete = async () => {
    if (!user.is?.pub) return alert('Not authenticated');
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      gun.get('feedposts').get(id).put(null);
      const userPostsRef = gun.get(`user/${user.is.pub}/posts`);
      userPostsRef.map().once((data, key) => {
        if (data?.post_id === id) {
          userPostsRef.get(key).put(null);
        }
      });
      gun.get(`post/${id}`).put(null);
      toast.success('Post deleted');
      navigate('/');
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };

  useEffect(() => {
    fetchPost(id, (data) => {
      if (data) {
        console.log('Fetched post:', data); // ✅ debug here
        setpostData(data);
      } else {
        console.warn('Post not found:', id);
      }
    });
  }, [id]);

  if (!postData)
    return <p className="text-center py-20 text-gray-500">Loading post...</p>;

  const formattedDate = formatRelativeTime(postData.createdAt);

  return (
    <div className="w-full flex justify-center py-8 px-4">
      <div className="bg-white w-full max-w-[540px] mx-auto rounded-xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between">
          {adminChecked && isAdmin && (
            <Menu as="div" className="relative inline-block text-left z-10">
              <Menu.Button className="text-gray-500 hover:text-black transition">
                <i className="fi fi-rr-menu-dots text-xl"></i>
              </Menu.Button>
              <Menu.Items className="absolute right-0 mt-2 w-28 origin-top-right bg-white divide-y divide-gray-100 rounded-md shadow-lg">
                <div className="px-1 py-1">
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => setEditpostData(postData)}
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
                        onClick={handleDelete}
                        className={`${
                          active ? 'bg-red-100 text-red-600' : 'text-red-500'
                        } w-full text-left px-3 py-2 text-sm`}
                      >
                        ❌ Delete
                      </button>
                    )}
                  </Menu.Item>
                </div>
              </Menu.Items>
            </Menu>
          )}
        </div>

        {/* Post content */}
        <FeedPost
          post={postData}
          isAdmin={isAdmin}
          onEdit={(p) => setEditpostData(p)}
          onDelete={handleDelete}
        />

        <div className="px-4 py-3 text-right">
          <p className="text-xs text-gray-500">{formattedDate}</p>
        </div>
      </div>

      {isPricingOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
          <div className="bg-white rounded-lg p-6 w-[90vw] max-w-sm relative">
            <button
              onClick={() => setIsPricingOpen(false)}
              className="absolute top-2 right-3 text-gray-600 text-lg"
            >
              ✖
            </button>
            <h3 className="text-xl font-bold mb-4">מחיר לפי כמות</h3>
            <ul className="space-y-2 text-right">
              {pricing.map((tier) => (
                <li key={tier.id} className="text-gray-800">
                  <span className="font-medium">
                    {tier.min}–{tier.max} גרם:
                  </span>{' '}
                  <span className="font-bold">{tier.price}₪</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {editpostData && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center"
          onClick={() => setEditpostData(null)}
        >
          <div
            className="bg-white rounded-lg max-w-xl w-full p-6 shadow-lg relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-black"
              onClick={() => setEditpostData(null)}
            >
              <i className="fi fi-rr-cross"></i>
            </button>
            <h3 className="text-lg font-semibold mb-4">Edit Post</h3>
            <PostEditModal
              post={editpostData}
              onClose={() => setEditpostData(null)}
              onSave={(updated) => {
                setpostData(updated);
                setEditpostData(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PostCard;
