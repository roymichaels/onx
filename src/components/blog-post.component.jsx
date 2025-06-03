import { useEffect, useState, useContext } from 'react';
import { gun, user } from '../common/gun';
import { useParams, useNavigate } from 'react-router-dom';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { Menu } from '@headlessui/react';
import PostEditModal from './PostEditModal';
import Stories from './StoriesComponent';
import { toast } from 'react-hot-toast';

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

const PostPostCard = () => {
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
      // Remove from feedposts
      gun.get('feedposts').get(id).put(null);

      // Remove from user's posts
      const userPostsRef = gun.get(`user/${user.is.pub}/posts`);
      userPostsRef.map().on((data, key) => {
        if (data?.post_id === id) {
          userPostsRef.get(key).put(null);
        }
      });

      // Remove the post itself
      gun.get(`post/${id}`).put(null);

      toast.success('Post deleted');
      navigate('/'); // Go back to homepage
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };

  useEffect(() => {
    if (!user.is) {
      user.recall({ sessionStorage: true });
      return;
    }

    const fetchpost = async () => {
      const postRef = gun.get(`post/${id}`);
      postRef.on((meta) => {
        if (!meta || typeof meta !== 'object') {
          console.warn('Post not found or malformed:', meta);
          return;
        }

        const banner = Array.isArray(meta.banner)
          ? meta.banner
          : [
              {
                url:
                  typeof meta.banner === 'string'
                    ? meta.banner
                    : meta.banner?.url || '',
                type: meta.banner?.endsWith('.mp4') ? 'video' : 'image',
              },
            ];

        setpostData({
          ...meta,
          banner,
          title: meta.title || '',
          des: meta.des || '',
          caption: meta.caption || '',
          category: meta.category || '',
          authorUsername: meta.authorUsername || 'הקונגרס הציוני',
          createdAt: meta.createdAt || new Date().toISOString(),
        });

        // Fetch pricing tiers
        gun
          .get(`pricing/${meta.category}`)
          .map()
          .once((tier) => {
            if (tier && tier.id) {
              setPricing((prev) => {
                const exists = prev.find((t) => t.id === tier.id);
                if (exists) return prev;
                return [...prev, tier];
              });
            }
          });
      });
    };

    fetchpost();
  }, [id, user.is]);

  if (!postData)
    return <p className="text-center py-20 text-gray-500">Loading post...</p>;

  const formattedDate = formatRelativeTime(postData.createdAt);

  return (
    <div className="w-full flex justify-center py-8 px-4">
      <div className="bg-white w-full max-w-[768px] rounded-xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <img
              src="https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK"
              alt="Profile"
              className="w-11 h-11 rounded-full object-cover"
            />
            <div className="text-sm">
              <p className="font-bold text-xl">{postData.authorUsername}</p>
              <p className="font-semibold">@TheCongress</p>
              <p className="text-gray-400 text-xs">{formattedDate}</p>
            </div>
          </div>
          {adminChecked && isAdmin && (
            <div className="relative z-10">
              <Menu as="div" className="relative inline-block text-left">
                <Menu.Button className="text-gray-500 hover:text-black transition">
                  <i className="fi fi-rr-menu-dots text-xl"></i>
                </Menu.Button>
                <Menu.Items className="absolute right-0 mt-2 w-28 origin-top-right bg-white border border-gray-200 divide-y divide-gray-100 rounded-md shadow-lg focus:outline-none z-50">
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
            </div>
          )}
        </div>
        {/* Banner */}
        <div className="w-full aspect-square bg-gray-100">
          {Array.isArray(postData.banner) &&
            postData.banner[0]?.url &&
            (postData.banner[0].type === 'video' ? (
              <video
                src={postData.banner[0].url}
                controls
                playsInline
                controlsList="nodownload"
                preload="metadata"
                className="w-full h-full object-cover"
                webkit-playsinline="true"
              />
            ) : (
              <img
                src={postData.banner[0].url}
                alt="Post"
                className="w-full h-full object-cover"
              />
            ))}
        </div>
        {/* Stories for this post post */}
        <hr className="my-4" />
        <Stories dataPath={`post/${id}/stories`} isAdmin={isAdmin} />
        <hr className="my-4" />
        {/* Category */}
        {postData.category && (
          <div className="px-4 pt-4">
            <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
              {postData.category}
            </span>
          </div>
        )}
        {/* Title */}
        <div className="px-4 pt-2">
          <h2 className="text-2xl font-bold">{postData.title}</h2>
        </div>
        {/* Description */}
        {postData.des && (
          <div className="px-4 pt-2">
            <p className="text-gray-700">{postData.des}</p>
          </div>
        )}
        {/* strainType */}
        {postData.strainType && (
          <div className="px-4 pt-4">
            <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
              {postData.strainType.charAt(0).toUpperCase() +
                postData.strainType.slice(1)}
            </span>
          </div>
        )}
        {pricing.length > 0 && (
          <div className="px-4 pt-2">
            <button
              onClick={() => setIsPricingOpen(true)}
              className="btn-light text-sm border text-blue-600 border-blue-400 px-3 py-1 rounded hover:bg-blue-50 transition"
            >
              הצג טווחי מחירים
            </button>
          </div>
        )}

        {/* Caption */}
        {postData.caption && (
          <div className="px-4 pt-2">
            <div
              className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words"
              dir="rtl"
              dangerouslySetInnerHTML={{
                __html: postData.caption
                  .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // bold **text**
                  .replace(
                    /\[(.*?)\]\((.*?)\)/g,
                    '<a href="$2" class="text-blue-600 underline" target="_blank">$1</a>'
                  ) // [text](url)
                  .replace(/\n/g, '<br />'), // line breaks
              }}
            ></div>
          </div>
        )}
        {/* Created At */}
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

      {/* Edit Modal */}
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

export default PostPostCard;
