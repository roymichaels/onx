import { useState, useContext, useEffect } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { nanoid } from 'nanoid';
import { useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { EditorContext } from '../pages/editor.pages';
import Tag from './tags.component';
import { gun, user } from '../common/gun';
import CategorySelector from './CategorySelector';
import axios from 'axios';

const PublishForm = () => {
  const navigate = useNavigate();
  const characterLimit = 200;
  const tagLimit = 10;

  const {
    blog,
    blog: {
      banner = '',
      title = '',
      tags = [],
      des = '',
      type = 'article',
      category = '',
      content = { blocks: [] },
    },
    setEditorState,
    setBlog,
  } = useContext(EditorContext);

  const [categories, setCategories] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetchCategories = () => {
      gun
        .get('categories')
        .map()
        .once((category) => {
          if (category) {
            setCategories((prev) => [...prev, category]);
          }
        });
    };

    user.get('alias').once((alias) => {
      const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
        .split(',')
        .map((username) => username.trim());
      if (ADMIN_USERNAMES.includes(alias)) {
        setIsAdmin(true);
      }
    });

    fetchCategories();
  }, []);

  const handleBlockTitleChange = (e) =>
    setBlog({ ...blog, title: e.target.value });
  const handleBlockDesChange = (e) => setBlog({ ...blog, des: e.target.value });

  const handleTitleKeyDown = (e) => {
    if (e.keyCode === 13) e.preventDefault();
  };

  const handleKeyDown = (e) => {
    if (e.keyCode === 13 || e.keyCode === 188) {
      e.preventDefault();
      const tag = e.target.value.trim();
      if (!tag) return (e.target.value = '');
      if (tags.length < tagLimit && !tags.includes(tag)) {
        setBlog({ ...blog, tags: [...tags, tag] });
      } else {
        toast.error(`You can add a maximum of ${tagLimit} tags.`);
      }
      e.target.value = '';
    }
  };

  const handleCreateCategory = async ({ name, image }) => {
    if (!name || !image) {
      toast.error('Category name and image are required.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('file', image);

      const res = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: import.meta.env.VITE_PINATA_JWT,
          },
        }
      );

      const imageUrl = `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
      const newCategory = { key: nanoid(), name, imageUrl };
      gun.get('categories').set(newCategory);
      setCategories((prev) => [...prev, newCategory]);
      toast.success('Category created successfully!');
    } catch (error) {
      console.error('Error creating category:', error);
      toast.error('Failed to create category. Please try again.');
    }
  };

  const handleCategorySelect = (catKey) => {
    setBlog({ ...blog, category: catKey });
  };

  const handlePublish = async () => {
    const alias = await new Promise((resolve) =>
      user.get('alias').once(resolve)
    );
    if (!alias || typeof alias !== 'string')
      return toast.error('Missing or invalid username.');
    if (!title.trim()) return toast.error('Title is required');
    if (!banner) return toast.error('Banner is required');
    if (!des.trim()) return toast.error('Description is required');
    if (!content?.blocks?.length) return toast.error('Content is required');
    if (!user.is?.pub) return toast.error('User must be signed in');

    const blogID = nanoid();
    const cleanBlocks = content.blocks.reduce((acc, block, i) => {
      try {
        if (!block || typeof block !== 'object') return acc;
        if (typeof block.type !== 'string' || typeof block.data !== 'object')
          return acc;
        const newBlock = { ...block, order: i };
        if (block.type === 'image') {
          const fileUrl = block.data.file?.url || block.data.file;
          if (typeof fileUrl === 'string') newBlock.data.file = fileUrl;
          else return acc;
        }
        JSON.stringify(newBlock.data);
        acc.push(newBlock);
      } catch (error) {
        console.error('Error processing block:', error);
      }
      return acc;
    }, []);

    if (cleanBlocks.length === 0)
      return toast.error('Nothing valid to publish.');
    if (!category || typeof category !== 'string')
      return toast.error('Invalid category selected.');

    const blogMeta = {
      blog_id: blogID,
      type,
      title,
      banner,
      des,
      createdAt: new Date().toISOString(),
      authorUsername: alias,
      category: category.trim().toLowerCase(),
      activity: { total_likes: 0, total_comments: 0, total_reads: 0 },
      blockCount: cleanBlocks.length,
    };

    try {
      const blogRef = gun.get(`blog/${blogID}`);
      blogRef.put(blogMeta);
      tags.forEach((tag, i) => {
        if (tag?.trim()) blogRef.get('tags').get(`${i}`).put(tag.trim());
      });
      cleanBlocks.forEach((block, i) => {
        blogRef.get('blocks').get(`${i}`).put(block);
      });
      const userRef = gun.get(`user/${user.is.pub}`);
      userRef.get('posts').set(blogRef);
      blogRef.get('author').put(userRef);

      toast.success('Published!');
      setEditorState('editor');
      setTimeout(() => navigate('/'), 700);
    } catch (error) {
      console.error('Error publishing blog:', error);
      toast.error('Failed to publish. Please try again.');
    }
  };

  return (
    <AnimationWrapper>
      <Toaster />
      <button
        className="w-12 h-12 absolute right-[5vw] z-10 top-[5%] lg:top-[10%]"
        onClick={() => setEditorState('editor')}
      >
        <i className="fi fi-br-cross"></i>
      </button>
      <section className="w-full min-h-screen flex flex-col items-center px-4 py-12 gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="w-full max-w-[550px]">
          <p className="text-dark-grey mb-1">Preview</p>
          <div className="w-full max-w-[550px] rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
            {banner && (
              <img
                src={banner}
                alt="Banner Preview"
                className="w-full h-auto object-cover"
              />
            )}
          </div>
          <h1 className="text-4xl font-medium mt-2 leading-tight line-clamp-2">
            {title}
          </h1>
          <p className="text-dark-grey mb-2 mt-9">Category</p>
          <CategorySelector
            selectedCategory={category}
            setSelectedCategory={handleCategorySelect}
            categories={categories}
            isAdmin={true}
          />
          <p className="font-gelasio text-2xl leading-7 mt-4">{des}</p>
        </div>

        <div className="border-grey lg:border-1 lg:pl-8">
          <p className="text-dark-grey mb-2 mt-9">Title</p>
          <input
            type="text"
            onChange={handleBlockTitleChange}
            placeholder="Blog Title"
            value={title}
            className="input-box pl-4"
          />
          <p className="text-dark-grey mb-2 mt-9">Short Description</p>
          <textarea
            onKeyDown={handleTitleKeyDown}
            maxLength={characterLimit}
            value={des}
            onChange={handleBlockDesChange}
            className="h-40 resize-none leading-7 input-box pl-4"
          ></textarea>
          <p className="mt-1 text-dark-grey text-sm text-right">
            {characterLimit - des.length} characters left
          </p>
          <p className="text-dark-grey mb-2 mt-9">Topics</p>
          <div className="relative input-box pl-2 py-2 pb-4 h-auto">
            <input
              type="text"
              onKeyDown={handleKeyDown}
              placeholder="Topics"
              className="input-box sticky bg-white focus:bg-white top-0 left-0 pl-4 mb-3"
            />
            {tags.map((tag, i) => (
              <Tag tag={tag} key={i} tagIndex={i} />
            ))}
          </div>
          <p className="mt-1 mb-4 text-black text-right">
            {tagLimit - tags.length} Tags left
          </p>
          <button onClick={handlePublish} className="btn-dark px-8">
            Publish
          </button>
        </div>
      </section>
    </AnimationWrapper>
  );
};

export default PublishForm;
