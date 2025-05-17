import { Link, useParams } from 'react-router-dom';
import { useEffect, useState, useContext } from 'react';
import EditorJS from '@editorjs/editorjs';
import { gun } from '../common/gun';
import { UserContext } from '../App';
import { tools } from '../components/tools.component'; // adjust path if needed

const BlogPostCard = () => {
  // const { userAuth } = useContext(UserContext); // NOT USED
  const { id } = useParams();
  const [blogData, setBlogData] = useState(null);

  useEffect(() => {
    const blogRef = gun.get(`blog/${id}`);

    blogRef.once((meta) => {
      if (!meta) return;

      const baseMeta = {
        blog_id: meta.blog_id,
        title: meta.title,
        des: meta.des,
        banner: meta.banner,
        createdAt: meta.createdAt,
        authorUsername: meta.authorUsername || 'Anonymous',
        authorProfileImg: meta.authorProfileImg || '/default-avatar.png', // SAFETY
      };

      // Fetch tags
      const tags = [];
      blogRef
        .get('tags')
        .map()
        .once((tag) => {
          if (tag && typeof tag === 'string' && !tags.includes(tag)) {
            tags.push(tag);
          }
        });

      // Fetch blocks as objects and sort them by order
      const blocks = [];
      blogRef
        .get('blocks')
        .map()
        .once((block) => {
          if (block?.type && block?.data) {
            blocks.push({
              type: block.type,
              data: block.data,
              order: block.order || 0,
            });
          }
        });
      setTimeout(() => {
        // Sort by order property before rendering!
        blocks.sort((a, b) => (a.order || 0) - (b.order || 0));
        setBlogData({ ...baseMeta, tags, blocks });
      }, 500);
    });
  }, [id]);

  useEffect(() => {
    if (blogData?.blocks?.length) {
      new EditorJS({
        holder: 'viewer',
        readOnly: true,
        data: {
          blocks: blogData.blocks,
        },
        tools,
      });
    }
  }, [blogData]);

  if (!blogData)
    return <p className="text-center py-20 text-gray-500">Loading blog...</p>;

  const formattedDate = new Date(blogData.createdAt).toLocaleDateString(
    'en-US',
    {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }
  );

  return (
    <div className="w-full flex justify-center py-8">
      <div className="bg-white rounded-2xl shadow-md max-w-[480px] w-full border border-gray-200 ">
        {/* Header */}
        <div className="flex items-center  px-4 pt-4 pb-2 justify-between">
          <div className="flex items-center gap-3  ">
            <Link to={`/profile/${blogData.authorUsername}`}>
              <img
                src={blogData.authorProfileImg || '/default-avatar.png'}
                alt="Profile"
                className=" w-10 h-10 rounded-full object-cover border-b border-gray-300 "
              />
            </Link>
            <div>
              <span className="font-semibold">
                @{blogData.authorUsername || 'unknown'}
              </span>
              <span className="text-xs text-gray-400 ml-4">
                {formattedDate}
              </span>
            </div>
          </div>
          <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
            <i className="fi fi-rr-menu-dots"></i>
          </button>
        </div>

        {/* Main Image */}
        <div className="w-full aspect-[4/3] bg-gray-100 flex items-center justify-center overflow-hidden">
          {blogData.banner ? (
            <img
              src={blogData.banner}
              alt={blogData.title}
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="text-gray-400">No Image</div>
          )}
        </div>

        {/* Actions (like/comment/share) */}
        <div className="flex items-center gap-6 px-4 py-2">
          <button className="hover:text-red-500 transition">
            <i className="fi fi-rr-heart text-xl"></i>
          </button>
          <button>
            <i className="fi fi-rr-comment text-xl"></i>
          </button>
          <button>
            <i className="fi fi-rr-paper-plane text-xl"></i>
          </button>
        </div>

        {/* Likes */}
        <div className="px-4 text-sm font-bold text-gray-700 mb-1">0 likes</div>

        {/* Description */}
        <div className="px-4 pb-3">
          <span className="font-bold">@{blogData.authorUsername}</span>
          <span className="ml-2 text-gray-800">{blogData.title}</span>
          {/* Category */}
          {blog.category && (
            <span className="inline-block bg-blue-100 text-blue-700 rounded-full px-3 py-1 text-xs font-semibold mb-2 mr-2">
              {blogData.category}
            </span>
          )}

          {blogData.des && (
            <div className="text-gray-600 text-sm mt-1">{blogData.des}</div>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-2 mt-2">
            {Object.values(blogData.tags || {}).map((tag, i) => (
              <span
                key={i}
                className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-xs font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* Article Content */}
          {blogData.blocks?.length > 0 && (
            <div className="px-4 pb-4">
              <div id="viewer" className="prose prose-sm max-w-none"></div>
            </div>
          )}

          {/* Footer */}
          <div className="px-4 pb-2 text-xs text-gray-400">{formattedDate}</div>
        </div>
      </div>
    </div>
  );
};

export default BlogPostCard;
