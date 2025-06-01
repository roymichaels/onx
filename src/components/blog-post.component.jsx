import { useEffect, useState, useRef, useContext } from 'react';
import { gun, user } from '../common/gun';
import { useParams, useNavigate } from 'react-router-dom';
import BlogPostRenderer from './BlogPostRenderer';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import { Menu } from '@headlessui/react';
import BlogEditModal from './BlogEditModal';
import BlogPostStories from './BlogPostStories';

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
    title: '',
    tags: [],
    des: '',
    type: 'article',
    category: '',
    blocks: [],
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

      const banner = Array.isArray(meta.banner)
        ? meta.banner
        : [
            {
              url:
                typeof meta.banner === 'string'
                  ? meta.banner
                  : meta.banner?.url || '',
              type:
                typeof meta.banner?.type === 'string'
                  ? meta.banner.type
                  : (meta.banner?.url || meta.banner)?.endsWith('.mp4')
                  ? 'video'
                  : 'image',
            },
          ];

      const tags = [];
      await new Promise((resolve) => {
        blogRef
          .get('tags')
          .map()
          .once((tag) => {
            if (tag && typeof tag === 'string' && !tags.includes(tag))
              tags.push(tag);
          });
        setTimeout(resolve, 200);
      });

      const blocks = [];
      await new Promise((resolve) => {
        blogRef
          .get('blocks')
          .map()
          .once(async (block, key) => {
            if (block && typeof block === 'object') {
              let data = block.data;
              if (data && data['#']) {
                data = await new Promise((r) => gun.get(data['#']).once(r));
              }
              if (block.type === 'image' && data?.file?.['#']) {
                const fileData = await new Promise((r) =>
                  gun.get(data.file['#']).once(r)
                );
                data = { ...data, file: fileData };
              }
              blocks.push({
                type: block.type,
                data,
                order: block.order || parseInt(key) || 0,
              });
            }
          });
        setTimeout(resolve, 500);
      });

      blocks.sort((a, b) => (a.order || 0) - (b.order || 0));

      setBlogData({
        ...meta,
        banner,
        tags,
        blocks,
      });

      // ✅ FIX: Move pricing fetch logic *inside* fetchBlog
      if (meta?.category) {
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

  if (!blogData)
    return <p className="text-center py-20 text-gray-500">Loading blog...</p>;

  const {
    title,
    des,
    banner,
    createdAt,
    authorUsername,
    category,
    tags,
    blocks,
  } = blogData;

  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const [editBlogData, setEditBlogData] = useState(null);

  return (
    <div className="w-full flex justify-center py-8 px-4">
      <div className="bg-white w-full max-w-[768px] lg:max-w-[900px] xl:max-w-[1024px] rounded-xl shadow-lg overflow-hidden border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <img
              src="https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK"
              alt="Profile"
              className="w-11 h-11 rounded-full object-cover"
            />
            <div className="text-sm">
              <p className="font-semibold">@{authorUsername}</p>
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

        <div className="w-full aspect-square rounded-lg bg-grey mt-4">
          {Array.isArray(banner) &&
            banner[0]?.url &&
            (banner[0].type === 'video' ? (
              <video
                src={banner[0].url}
                controls
                className="w-full h-full object-cover rounded"
              />
            ) : (
              <img
                src={banner[0].url}
                alt="Banner"
                className="w-full h-full object-cover rounded"
                onError={(e) => (e.currentTarget.src = 'FALLBACK_IMAGE.png')}
              />
            ))}
        </div>

        <hr />
        <BlogPostStories blogId={id} isAdmin={isAdmin} />
        <hr />

        <div className="px-4 pb-3">
          <span className="font-bold">@{authorUsername}</span>
          <div className="px-6 py-4 space-y-2">
            <span className="text-xs font-semibold">{title}</span>
            {category && (
              <span className="bg-blue-50 text-blue-600 text-xs px-2 py-1 rounded-full">
                {category}
              </span>
            )}
            {pricing.length > 0 && (
              <div className="mt-6 flex justify-start">
                <button
                  onClick={() => setIsPricingOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-black rounded hover:bg-gray-800"
                >
                  <i className="fi fi-rr-money-check-edit"></i>
                  View Pricing
                </button>
              </div>
            )}

            {des && <p className="text-gray-600">{des}</p>}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {tags.map((tag, i) => (
                  <span
                    key={i}
                    className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <hr className="my-4" />

          <div className="px-6 py-4 text-base leading-7 md:text-lg md:leading-8 lg:text-xl lg:leading-9">
            <h1 className="text-4xl font-semibold whitespace-pre-line leading-snug">
              {title}
            </h1>
            <BlogPostRenderer blocks={blocks} />
          </div>

          <div className="px-4 pb-2 text-xs text-gray-400">{formattedDate}</div>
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

            {/* 🛠️ Add your actual editor component here */}
            {editBlogData && (
              <BlogEditModal
                blog={editBlogData}
                onClose={() => setEditBlogData(null)}
                onSave={(updated) => {
                  setBlogData(updated); // assuming you want to update the current blog being viewed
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
