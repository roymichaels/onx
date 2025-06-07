import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu } from '@headlessui/react';
import { toast } from 'react-hot-toast';

import { getCategoryByKey, useLikes, addShare } from '../common/feedpost';
import { fetchPost } from '../common/post';
import { gun, user } from '../common/gun';
import Stories from './StoriesComponent';
import PostEditModal from './PostEditModal';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';

const defaultImage =
  'https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK';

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

const FeedPost = ({ post }) => {
  const [category, setCategory] = useState({});
  const [postData, setPostData] = useState(post || null);
  const [editPostData, setEditPostData] = useState(null);
  const [pricing, setPricing] = useState([]);
  const [isPricingOpen, setIsPricingOpen] = useState(false);

  const { liked, likesCount, toggleLike } = useLikes(post?.post_id);
  const { userAuth } = useContext(UserContext);
  const { isAdmin, adminChecked } = useAdmin();
  const navigate = useNavigate();

  useEffect(() => {
    if (!post?.category) return;
    getCategoryByKey(post.category).then((cat) => cat && setCategory(cat));
  }, [post?.category]);

  useEffect(() => {
    if (!post?.des || !post?.caption || !post?.createdAt) {
      fetchPost(post.post_id, (fullPost) => fullPost && setPostData(fullPost));
    }
  }, [post]);

  const handleShare = () => addShare(post.post_id);

  const handleDelete = () => {
    if (!user.is?.pub) return alert('Not authenticated');
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    gun.get('feedposts').get(post.post_id).put(null);
    const userPostsRef = gun.get(`user/${user.is.pub}/posts`);
    userPostsRef.map().once((data, key) => {
      if (data?.post_id === post.post_id) {
        userPostsRef.get(key).put(null);
      }
    });
    gun.get(`post/${post.post_id}`).put(null);
    toast.success('Post deleted');
    navigate('/');
  };

  if (!postData) return null;

  const formattedDate = formatRelativeTime(postData.createdAt);

  return (
    <div className="bg-white shadow rounded-lg mb-6">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200">
            <img
              src={category?.imageUrl || defaultImage}
              alt={category?.name || 'Category'}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-sm font-semibold">
              {postData.authorUsername || 'User'}
            </p>
            <p className="text-xs text-gray-500">{formattedDate}</p>
          </div>
        </div>
        {adminChecked && isAdmin && (
          <Menu as="div" className="relative inline-block text-left z-10">
            <Menu.Button className="text-gray-500 hover:text-black transition">
              <i className="fi fi-rr-menu-dots text-xl"></i>
            </Menu.Button>
            <Menu.Items className="absolute right-0 mt-2 w-28 origin-top-right bg-white border border-gray-200 divide-y divide-gray-100 rounded-md shadow-lg">
              <div className="px-1 py-1">
                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={() => setEditPostData(postData)}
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

      {/* Banner */}
      {postData.banner && (
        <div className="w-full aspect-square bg-gray-100">
          <img
            src={
              Array.isArray(postData.banner)
                ? postData.banner[0]?.url || ''
                : postData.banner?.url || postData.banner
            }
            alt={postData.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Actions */}
      <div className="p-3 flex justify-between items-center">
        <div className="flex gap-4 text-xl">
          {/* <button onClick={toggleLike}>
            <i
              className={`fi ${
                liked ? 'fi-sr-heart text-red-500' : 'fi-rr-heart'
              }`}
            ></i>
          </button> */}
          <button onClick={handleShare}>
            <i className="fi fi-rr-paper-plane-top"></i>
          </button>
        </div>
        {/* <span className="text-xs text-gray-500">{likesCount} likes</span> */}
      </div>

      {/* Content */}
      <div className="px-4 pb-4 text-sm leading-snug">
        <h2 className="font-bold text-lg">{postData.title}</h2>
        {postData.des && <p className="text-gray-600 mt-1">{postData.des}</p>}
        {postData.caption && (
          <div
            className="text-sm text-gray-700 leading-relaxed mt-2 whitespace-pre-wrap break-words"
            dir="rtl"
            dangerouslySetInnerHTML={{
              __html: postData.caption
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(
                  /\[(.*?)\]\((.*?)\)/g,
                  '<a href="$2" class="text-blue-600 underline" target="_blank" rel="noopener noreferrer">$1</a>'
                )
                .replace(/\n/g, '<br />'),
            }}
          ></div>
        )}
      </div>

      {/* Stories */}
      <div className="border-t border-gray-100 py-4">
        <Stories dataPath={`post/${post.post_id}/stories`} isAdmin={isAdmin} />
      </div>

      {/* Edit Modal */}
      {editPostData && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center"
          onClick={() => setEditPostData(null)}
        >
          <div
            className="bg-white rounded-lg max-w-xl w-full p-6 shadow-lg relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-black"
              onClick={() => setEditPostData(null)}
            >
              <i className="fi fi-rr-cross"></i>
            </button>
            <h3 className="text-lg font-semibold mb-4">Edit Post</h3>
            <PostEditModal
              post={editPostData}
              onClose={() => setEditPostData(null)}
              onSave={(updated) => {
                setPostData(updated);
                setEditPostData(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedPost;
