import { useEffect, useState, useRef } from 'react';
import { gun, user } from '../common/gun';
import { Link, useParams, useNavigate } from 'react-router-dom';
import BlogPostRenderer from './BlogPostRenderer';
import AnimationWrapper from '../common/page-animation';

const BlogPostCard = () => {
  const { id } = useParams();
  const [blogData, setBlogData] = useState({
    banner: '',
    title: '',
    tags: [],
    des: '',
    type: 'article',
    category: '',
    blocks: [],
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDelete = () => {
    if (!user.is?.pub) return alert('Not authenticated');
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this blog?'
    );
    if (!confirmDelete) return;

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

      // Get banner URL and transform to match PublishForm format
      const bannerUrl = meta.banner;
      const banner = [
        {
          url: bannerUrl,
          type: bannerUrl?.endsWith('.mp4') ? 'video' : 'image',
        },
      ];

      // Fetch tags
      const tags = [];
      await new Promise((resolve) => {
        blogRef
          .get('tags')
          .map()
          .once((tag) => {
            if (tag && typeof tag === 'string' && !tags.includes(tag)) {
              tags.push(tag);
            }
          });
        setTimeout(resolve, 200);
      });

      // Fetch blocks with data resolution
      const blocks = [];
      await new Promise((resolve) => {
        blogRef
          .get('blocks')
          .map()
          .once(async (block, key) => {
            if (block && typeof block === 'object') {
              const { type, order } = block;

              // Resolve data if it's a reference
              let data = block.data;
              if (data && data['#']) {
                data = await new Promise((r) => gun.get(data['#']).once(r));
              }

              // For image blocks, handle file references
              if (type === 'image' && data?.file?.['#']) {
                const fileData = await new Promise((r) =>
                  gun.get(data.file['#']).once(r)
                );
                data = { ...data, file: fileData };
              }

              if (type && data) {
                blocks.push({
                  type,
                  data,
                  order: order || parseInt(key) || 0,
                });
              }
            }
          });
        setTimeout(resolve, 500); // Increased timeout for data resolution
      });

      // Sort blocks by order
      blocks.sort((a, b) => (a.order || 0) - (b.order || 0));

      // Debug logs
      console.log('Fetched meta:', meta);
      console.log('Transformed banner:', banner);
      console.log('Fetched blocks:', blocks);

      setBlogData({
        ...meta,
        banner,
        tags,
        blocks,
      });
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
    authorProfileImg,
    category,
    tags,
    blocks,
  } = blogData;

  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="w-full flex justify-center py-8 px-4">
      <div className="bg-black w-full max-w-[768px] lg:max-w-[900px] xl:max-w-[1024px] rounded-xl shadow-lg overflow-hidden border border-gray-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <Link to={`/profile/${authorUsername}`}>
              <img
                src={authorProfileImg}
                alt="Profile"
                className="w-11 h-11 rounded-full object-cover"
              />
            </Link>
            <div className="text-sm">
              <p className="font-semibold">@{authorUsername}</p>
              <p className="text-gray-400 text-xs">{formattedDate}</p>
            </div>
          </div>
          <div className="relative" ref={dropdownRef}>
            <button
              className="text-gray-500 hover:text-black transition"
              onClick={() => setDropdownOpen(!dropdownOpen)}
            >
              <i className="fi fi-rr-menu-dots text-xl"></i>
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 bg-black border border-gray-200 rounded-md shadow-md z-50">
                <button
                  onClick={handleDelete}
                  className="block px-4 py-2 text-red-600 hover:bg-red-100 w-full text-left"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Banner - Exactly matching PublishForm */}
        <div className="w-full aspect-square rounded-lg bg-grey mt-4">
          {Array.isArray(banner) &&
            banner.length > 0 &&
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
              />
            ))}
        </div>
        {/* Actions */}
        <div className="flex items-center gap-4 px-6 py-3 border-t border-b border-gray-100">
          <button className="text-gray-500 hover:text-pink-500 transition">
            <i className="fi fi-rr-heart text-lg"></i>
          </button>
          <button className="text-gray-500 hover:text-blue-500 transition">
            <i className="fi fi-rr-comment text-lg"></i>
          </button>
          <button className="text-gray-500 hover:text-green-500 transition">
            <i className="fi fi-rr-paper-plane text-lg"></i>
          </button>
        </div>

        {/* Content */}
        <div className="px-4 pb-3">
          <span className="font-bold">@{authorUsername}</span>
          <div className="px-6 py-4 space-y-2">
            <span className="text-xs font-semibold">{title}</span>
            {category && (
              <span className="bg-blue-50 text-blue-600 text-xs px-2 py-1 rounded-full">
                {category}
              </span>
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
    </div>
  );
};

export default BlogPostCard;
