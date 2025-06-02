import { useEffect, useState, useContext } from 'react';
import { gun, user } from '../common/gun';
import { useParams, useNavigate } from 'react-router-dom';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { Menu } from '@headlessui/react';
import BlogEditModal from './BlogEditModal';
import Stories from './StoriesComponent';
import { toast } from 'react-toastify';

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

const BlogPostCard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, adminChecked } = useAdmin();
  const { userAuth } = useContext(UserContext);
  const [blogData, setBlogData] = useState(null);
  const [editBlogData, setEditBlogData] = useState(null);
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
      userPostsRef.map().once((data, key) => {
        if (data?.blog_id === id) {
          userPostsRef.get(key).put(null);
        }
      });

      // Remove tags and blocks
      const blogRef = gun.get(`blog/${id}`);
      blogRef
        .get('blocks')
        .map()
        .once((_, key) => blogRef.get('blocks').get(key).put(null));
      blogRef
        .get('tags')
        .map()
        .once((_, key) => blogRef.get('tags').get(key).put(null));
      blogRef.get('author').put(null);

      // Remove the blog itself
      blogRef.put(null);

      toast.success('Post deleted');
      navigate('/'); // Go back to homepage
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };

  useEffect(() => {
    const fetchBlog = async () => {
      const blogRef = gun.get(`blog/${id}`);
      blogRef.once((meta) => {
        if (!meta || typeof meta !== 'object') return;
        // Normalize banner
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
        setBlogData({
          ...meta,
          banner,
          title: meta.title || '',
          des: meta.des || '',
          caption: meta.caption || '',
          tags: meta.tags || [],
          category: meta.category || '',
          authorUsername: meta.authorUsername || 'הקונגרס הציוני',
          createdAt: meta.createdAt || new Date().toISOString(),
        });
      });
    };
    fetchBlog();
  }, [id]);

  if (!blogData)
    return <p className="text-center py-20 text-gray-500">Loading blog...</p>;

  const formattedDate = formatRelativeTime(blogData.createdAt);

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
              <p className="font-bold text-xl">{blogData.authorUsername}</p>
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
                          onClick={() => setEditBlogData(blogData)}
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
          {Array.isArray(blogData.banner) &&
            blogData.banner[0]?.url &&
            (blogData.banner[0].type === 'video' ? (
              <video
                src={blogData.banner[0].url}
                controls
                playsInline
                controlsList="nodownload"
                preload="metadata"
                className="w-full h-full object-cover"
                webkit-playsinline="true"
              />
            ) : (
              <img
                src={blogData.banner[0].url}
                alt="Post"
                className="w-full h-full object-cover"
              />
            ))}
        </div>

        {/* Stories for this blog post */}
        <hr className="my-4" />
        <Stories dataPath={`posts/${id}/stories`} isAdmin={isAdmin} />
        <hr className="my-4" />

        {/* Category */}
        {blogData.category && (
          <div className="px-4 pt-4">
            <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
              {blogData.category}
            </span>
          </div>
        )}

        {/* Title */}
        <div className="px-4 pt-2">
          <h2 className="text-2xl font-bold">{blogData.title}</h2>
        </div>

        {/* Description */}
        {blogData.des && (
          <div className="px-4 pt-2">
            <p className="text-gray-700">{blogData.des}</p>
          </div>
        )}
        {/* strainType */}
        {blogData.strainType && (
          <div className="px-4 pt-4">
            <span className="text-xs text-gray-500 uppercase font-semibold tracking-wide">
              {blogData.strainType.charAt(0).toUpperCase() +
                blogData.strainType.slice(1)}
            </span>
          </div>
        )}

        {/* Caption */}
        {blogData.caption && (
          <div className="px-4 pt-2">
            <p className="text-sm text-gray-600">{blogData.caption}</p>
          </div>
        )}

        {/* Tags */}
        {Array.isArray(blogData.tags) && blogData.tags.length > 0 && (
          <div className="px-4 pt-2 flex flex-wrap gap-2">
            {blogData.tags.map((tag, i) => (
              <span
                key={i}
                className="bg-gray-100 px-2 py-1 rounded-full text-gray-700 text-xs"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Created At */}
        <div className="px-4 py-3 text-right">
          <p className="text-xs text-gray-500">{formattedDate}</p>
        </div>
      </div>

      {/* Edit Modal */}
      {editBlogData && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center"
          onClick={() => setEditBlogData(null)}
        >
          <div
            className="bg-white rounded-lg max-w-xl w-full p-6 shadow-lg relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-black"
              onClick={() => setEditBlogData(null)}
            >
              <i className="fi fi-rr-cross"></i>
            </button>
            <h3 className="text-lg font-semibold mb-4">Edit Post</h3>
            <BlogEditModal
              blog={editBlogData}
              onClose={() => setEditBlogData(null)}
              onSave={(updated) => {
                setBlogData(updated);
                setEditBlogData(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogPostCard;
