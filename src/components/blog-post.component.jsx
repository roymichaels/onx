import { useEffect, useState, useContext } from 'react';
import { gun, user } from '../common/gun';
import { useParams, useNavigate } from 'react-router-dom';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { Menu } from '@headlessui/react';
import BlogEditModal from './BlogEditModal';
import BlogPostStories from './BlogPostStories';
import { toast } from 'react-hot-toast';

const BlogPostCard = () => {
  const [pricing, setPricing] = useState([]);
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [categories, setCategories] = useState([]);

  const { isAdmin, adminChecked } = useAdmin();
  const alias = user.is?.alias;
  const ENV_ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((u) => u.trim());
  const isAdminHere = isAdmin || (alias && ENV_ADMIN_USERNAMES.includes(alias));

  const { id } = useParams();
  const navigate = useNavigate();
  const { userAuth } = useContext(UserContext);
  const [blogData, setBlogData] = useState(null);
  const [editBlogData, setEditBlogData] = useState(null);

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
      toast.success('Blog deleted');
      navigate('/');
    }, 500);
  };

  // Fetch categories for pricing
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

  useEffect(() => {
    const fetchBlog = async () => {
      const blogRef = gun.get(`blog/${id}`);
      const meta = await new Promise((resolve) => blogRef.once(resolve));

      if (!meta || typeof meta !== 'object') return;
      console.log('Fetched blog data:', meta); // Debug log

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
        blog_id: meta.blog_id || id,
        banner,
        title: meta.title || '',
        caption: meta.caption || '',
        strainType: meta.strainType || '',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        category: meta.category || '',
        authorUsername: meta.authorUsername || 'הקונגרס הציוני',
        createdAt: meta.createdAt || new Date().toISOString(),
        updatedAt: meta.updatedAt || meta.createdAt || new Date().toISOString(),
      });

      // Fetch pricing if category exists
      if (meta.category) {
        gun
          .get('categories')
          .get(meta.category)
          .once((catData) => {
            if (catData?.pricing) {
              const parsed =
                typeof catData.pricing === 'string'
                  ? JSON.parse(catData.pricing)
                  : catData.pricing;
              setPricing(parsed || []);
            }
          });
      }
    };

    fetchBlog();
  }, [id]);

  if (!blogData) {
    return <p className="text-center py-20 text-gray-500">Loading blog...</p>;
  }

  const formattedDate = new Date(blogData.createdAt).toLocaleDateString(
    'en-US',
    {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }
  );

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
              <p className="font-semibold">{blogData.authorUsername}</p>
              <p className="font-semibold">@thecongress</p>

              <p className="text-gray-400 text-xs">{formattedDate}</p>
            </div>
          </div>

          {/* Admin Menu */}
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

        {/* Main Content */}
        <div className="w-full aspect-square bg-gray-100">
          {blogData.banner?.[0]?.url &&
            (blogData.banner[0].type === 'video' ? (
              <video
                src={blogData.banner[0].url}
                controls
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={blogData.banner[0].url}
                alt={blogData.title}
                className="w-full h-full object-cover"
              />
            ))}
        </div>

        <hr />
        <BlogPostStories blogId={id} />
        <hr />

        {/* Content Section */}
        <div className="px-6 py-4">
          {/* Strain Type */}
          {blogData.strainType && (
            <div className="mb-4">
              <span className="inline-block px-3 py-1 text-sm font-semibold rounded-full bg-gray-100 text-gray-800">
                {blogData.strainType.charAt(0).toUpperCase() +
                  blogData.strainType.slice(1)}
              </span>
            </div>
          )}

          {/* Title */}
          <h1 className="text-2xl font-bold mb-4">{blogData.title}</h1>

          {/* Category */}
          {blogData.category && (
            <div className="mb-4">
              <span className="text-sm text-gray-500 uppercase tracking-wide">
                Category: {blogData.category}
              </span>
              <button
                onClick={() => {
                  const categoryObj = categories.find(
                    (cat) => cat.key === blogData.category
                  );
                  if (categoryObj?.pricing) {
                    const parsed =
                      typeof categoryObj.pricing === 'string'
                        ? JSON.parse(categoryObj.pricing)
                        : categoryObj.pricing;
                    if (parsed?.length) {
                      setPricing(parsed);
                      setIsPricingOpen(true);
                    }
                  }
                }}
                className="ml-4 bg-black text-white px-4 py-2 rounded-lg text-sm hover:bg-gray-800 transition-colors"
              >
                View Pricing
              </button>
            </div>
          )}

          {/* Caption/Content */}
          <div className="mb-6">
            <p className="text-gray-800 whitespace-pre-wrap">
              {blogData.caption}
            </p>
          </div>

          {/* Tags */}
          {blogData.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {blogData.tags.map((tag, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-sm"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pricing Modal */}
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

      {/* Edit Modal */}
      {editBlogData && (
        <BlogEditModal
          blog={editBlogData}
          onClose={() => setEditBlogData(null)}
          onSave={(updated) => {
            setBlogData(updated);
            setEditBlogData(null);
            toast.success('Blog updated successfully');
          }}
        />
      )}
    </div>
  );
};

export default BlogPostCard;
