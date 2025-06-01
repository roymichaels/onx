import { useEffect, useState, useRef, useContext } from 'react';
import { gun, user } from '../common/gun';
import { useParams, useNavigate } from 'react-router-dom';
import BlogPostRenderer from './BlogPostRenderer';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { Menu } from '@headlessui/react';
import BlogEditModal from './BlogEditModal';
import Stories from './StoriesComponent';

const BlogPostCard = () => {
  const [pricing, setPricing] = useState([]);
  const [isPricingOpen, setIsPricingOpen] = useState(false);

  const { isAdmin, adminChecked } = useAdmin();
  const alias = user.is?.alias;
  const ENV_ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((u) => u.trim());
  const isAdminHere = isAdmin || (alias && ENV_ADMIN_USERNAMES.includes(alias));

  const { id } = useParams();
  const navigate = useNavigate();
  const { userAuth } = useContext(UserContext);
  const [blogData, setBlogData] = useState({
    banner: '',
    caption: '',
    tags: [],
    category: '',
  });
  console.log('[admin check]', {
    alias: user.is?.alias,
    isAdmin,
    adminChecked,
  });

  const handleDelete = () => {
    if (!user.is?.pub) return alert('Not authenticated');
    if (!window.confirm('Are you sure you want to delete this blog?')) return;

    const blogRef = gun.get(`blog/${id}`);
    const userPostsRef = gun.get(`user/${user.is.pub}/posts`);

    userPostsRef.map().once((data, key) => {
      if (data?.blog_id === id) {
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

    setTimeout(() => {
      alert('Blog deleted');
      navigate('/');
    }, 500);
  };

  useEffect(() => {
    const fetchBlog = async () => {
      const blogRef = gun.get(`blog/${id}`);
      const meta = await new Promise((resolve) => blogRef.once(resolve));
      if (!meta || typeof meta !== 'object') return;

      // Create consistent banner structure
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

      // Set blog data with proper structure
      setBlogData({
        ...meta,
        banner,
        title: meta.title, // Title from the new structure
        caption: meta.caption, // Caption from the new structure
        strainType: meta.strainType || '', // Strain type from the new structure
        tags: meta.tags || [],
        category: meta.category || '',
        authorUsername: meta.authorUsername || 'הקונגרס הציוני',
        createdAt: meta.createdAt || new Date().toISOString(),
      });
    };

    fetchBlog();
  }, [id]);

  if (!blogData)
    return <p className="text-center py-20 text-gray-500">Loading blog...</p>;

  const { banner, caption, tags } = blogData;

  const formattedDate = new Date(blogData.createdAt).toLocaleDateString(
    'en-US',
    {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }
  );
  const [editBlogData, setEditBlogData] = useState(null);

  return (
    <div className="w-full flex justify-center py-8 px-4">
      <div className="bg-white w-full max-w-[768px] rounded-xl shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <img
              src="https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK"
              alt="Profile"
              className="w-11 h-11 rounded-full object-cover"
            />
            <div className="text-sm">
              <p className="font-semibold">{blogData.authorUsername}</p>
              <p className="font-semibold">@TheCongress</p>

              <p className="text-gray-400 text-xs">{formattedDate}</p>
            </div>
          </div>
          {adminChecked && isAdminHere && (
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

        <div className="w-full aspect-square bg-gray-100">
          {Array.isArray(banner) &&
            banner[0]?.url &&
            (banner[0].type === 'video' ? (
              <video
                src={banner[0].url}
                controls
                playsInline
                controlsList="nodownload"
                preload="metadata"
                className="w-full h-full object-cover"
                webkit-playsinline="true"
              />
            ) : (
              <img
                src={banner[0].url}
                alt="Post"
                className="w-full h-full object-cover"
              />
            ))}
        </div>

        <hr />
        <Stories dataPath={`blog/${id}/stories`} />
        <hr />

        <div className="px-4 py-3">
          <div className="flex items-start space-x-2">
            <span className="font-bold">@{blogData.authorUsername}</span>
            <p className="text-sm">{caption}</p>
          </div>

          {tags.length > 0 && (
            <div className="mt-2 text-sm text-blue-600">
              {tags.map((tag, i) => (
                <span key={i} className="mr-2">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <p className="text-xs text-gray-500 mt-2">{formattedDate}</p>
        </div>
      </div>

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

            <p className="text-sm text-gray-600">
              Editor placeholder goes here.
            </p>

            {editBlogData && (
              <BlogEditModal
                blog={editBlogData}
                onClose={() => setEditBlogData(null)}
                onSave={(updated) => {
                  setBlogData(updated);
                  setEditBlogData(null);
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogPostCard;
