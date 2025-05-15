import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import EditorJS from '@editorjs/editorjs';
import { gun, user } from '../common/gun';
import { useContext } from 'react';
import { UserContext } from '../App';

const BlogPostCard = () => {
  const { userAuth } = useContext(UserContext);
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
        tags: meta.tags || [],
        createdAt: meta.createdAt,
        authorUsername: meta.authorUsername || 'Anonymous',
      };

      // Fetch blocks
      const blocks = [];
      blogRef
        .get('blocks')
        .map()
        .once((block) => {
          if (block?.type && block?.data) {
            blocks.push({ type: block.type, data: block.data });
          }
        });

      // Delay to allow mapping to finish
      setTimeout(() => {
        setBlogData({ ...baseMeta, blocks });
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
    <div className="w-full">
      <div className="flex gap-2 items-center mb-7">
        <Link to={`/profile/${userAuth.username}`}>
          <img
            src={userAuth.profile_img}
            alt="Profile"
            className="w-10 h-10 rounded-full"
          />
        </Link>
      </div>

      <h1 className="text-4xl font-bold leading-tight mb-2">
        {blogData.title}
      </h1>
      <p className="text-gray-500 text-lg mb-4">{blogData.des}</p>

      {blogData.tags && blogData.tags.length > 0 && (
        <div className="mb-3 flex items-center gap-4 text-dark-grey text-sm">
          <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full">
            #{blogData.tags[0]}
          </span>
          <div className="flex items-center gap-2">
            <i className="fi fi-rr-heart text-lg"></i>
            <span>0</span> {/* Placeholder for future total_likes */}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
        <span>{formattedDate}</span>
        <span>
          {Math.max(Math.round((blogData.blocks?.length || 1) * 0.5), 1)} min
          read
        </span>
      </div>
      <img
        src={blogData.banner}
        alt="profile image"
        className="rounded-xl mb-8 shadow-md"
      />

      <div className="flex flex-wrap gap-2 mb-10">
        {Object.values(blogData.tags || {}).map((tag, i) => (
          <span
            key={i}
            className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-xs font-medium"
          >
            #{tag}
          </span>
        ))}
      </div>

      <div id="viewer" className="prose prose-lg max-w-none"></div>
    </div>
  );
};

export default BlogPostCard;
