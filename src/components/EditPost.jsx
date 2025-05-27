import React, { useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { gun } from '../common/gun';
import { EditorContext } from './editor.pages';
import BlogEditor from '../components/blog-editor.component';

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setBlog } = useContext(EditorContext);

  useEffect(() => {
    const fetchPost = async () => {
      const blogRef = gun.get(`blog/${id}`);
      const meta = await new Promise((resolve) => blogRef.once(resolve));
      if (!meta || typeof meta !== 'object') {
        alert('Post not found');
        return navigate('/');
      }

      // Fetch blocks
      const blocks = [];
      await new Promise((resolve) => {
        blogRef
          .get('blocks')
          .map()
          .once((block, key) => {
            if (block && typeof block === 'object') {
              blocks.push({ ...block, order: parseInt(key) || 0 });
            }
          });
        setTimeout(resolve, 500);
      });

      // Sort blocks by order
      blocks.sort((a, b) => (a.order || 0) - (b.order || 0));

      // Set blog data in context
      setBlog({
        blog_id: id,
        title: meta.title || '',
        banner: meta.banner || '',
        thumbnail: meta.thumbnail || '',
        des: meta.des || '',
        category: meta.category || '',
        tags: meta.tags || [],
        content: { blocks },
      });
    };

    fetchPost();
  }, [id, setBlog, navigate]);

  return <BlogEditor />;
};

export default EditPost;
