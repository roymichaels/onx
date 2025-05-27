import { useState, useContext, useEffect } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { nanoid } from 'nanoid';
import { useNavigate } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { EditorContext } from '../pages/editor.pages';
import Tag from './tags.component';
import { gun, user } from '../common/gun';
import CategorySelector from './CategorySelector';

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

  // Categories with keys and display strings
  const categories = [
    { key: 'all', display: 'All 🏠 הכל' },
    { key: 'imported', display: 'Imported 🌍 מיובא' },
    { key: 'top_shelf', display: 'Top Shelf 🌟 מדף עליון' },
    { key: 'top_smalls', display: 'Top Smalls 💎 קטנים טופ' },
    { key: 'boutique_smalls', display: 'Boutique Smalls 🏷️ קטנים בוטיק' },
    { key: 'bits_premium', display: 'Bits Premium ✨ ביטס פרימיום' },
    {
      key: 'greenhouse_premium',
      display: 'Greenhouse Premium 🌱 חממה פרימיום',
    },
    { key: 'budget_friendly', display: 'Budget Friendly 💰 ידידותי לתקציב' },
    { key: 'hash', display: 'Hash 🍫 חשישים' },
    { key: 'dabs', display: 'Dabs 🍯 דאבים' },
    { key: 'vapes', display: 'Vapes 💨 אידוי' },
    { key: 'oils', display: 'Oils 🧴 שמני ״בליעה״' },
    { key: 'edibles', display: 'Edibles 🍬 אכילים' },
  ];

  const handleCloseEvent = () => setEditorState('editor');
  const handleBlockTitleChange = (e) =>
    setBlog({ ...blog, title: e.target.value });
  const handleBlockDesChange = (e) => setBlog({ ...blog, des: e.target.value });
  const handleTitleKeyDown = (e) => {
    if (e.keyCode === 13) e.preventDefault();
  };

  const handleKeyDown = (e) => {
    if (e.keyCode === 13 || e.keyCode === 188) {
      e.preventDefault();
      let tag = e.target.value.trim();
      if (!tag) return (e.target.value = '');
      if (tags.length < tagLimit && !tags.includes(tag)) {
        setBlog({ ...blog, tags: [...tags, tag] });
      } else {
        toast.error(`You can add maximum ${tagLimit} tags`);
      }
      e.target.value = '';
    }
  };

  const handleCategorySelect = (catKey) => {
    setBlog({ ...blog, category: catKey });
  };

  const handlePublish = async () => {
    const alias = await new Promise((resolve) =>
      user.get('alias').once(resolve)
    );
    if (!alias || typeof alias !== 'string') {
      toast.error('Missing or invalid username.');
      return;
    }
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!banner) {
      toast.error('Banner is required');
      return;
    }
    if (!des.trim()) {
      toast.error('Description is required');
      return;
    }
    if (!content?.blocks?.length) {
      toast.error('Content is required');
      return;
    }
    if (!user.is?.pub) {
      toast.error('User must be signed in');
      return;
    }

    const blogID = nanoid();
    const cleanBlocks = content.blocks.reduce((acc, block, i) => {
      try {
        if (!block || typeof block !== 'object') {
          console.warn('Invalid block:', block);
          return acc;
        }
        if (typeof block.type !== 'string' || typeof block.data !== 'object') {
          console.warn('Invalid block structure:', block);
          return acc;
        }
        const newBlock = { ...block, order: i };
        if (block.type === 'image') {
          const fileUrl = block.data.file?.url || block.data.file;
          if (typeof fileUrl === 'string') newBlock.data.file = fileUrl;
          else {
            console.warn('Invalid image file URL:', block.data.file);
            return acc;
          }
        }
        JSON.stringify(newBlock.data); // Ensure data is serializable
        acc.push(newBlock);
      } catch (error) {
        console.error('Error processing block:', error);
      }
      return acc;
    }, []);

    if (cleanBlocks.length === 0) {
      toast.error('Nothing valid to publish.');
      return;
    }

    if (!category || typeof category !== 'string') {
      console.warn('Invalid category:', category);
      toast.error('Invalid category selected.');
      return;
    }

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
      tags.forEach((tag) => {
        if (typeof tag !== 'string' || !tag.trim()) {
          console.warn('Invalid tag:', tag);
          return;
        }
        blogRef.get('tags').set(tag);
      });
      cleanBlocks.forEach((block, i) =>
        blogRef.get('blocks').get(i.toString()).put(block)
      );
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
        onClick={handleCloseEvent}
      >
        <i className="fi fi-br-cross"></i>
      </button>
      <section className="w-screen min-h-screen grid items-center lg:grid-cols-2 py-16 lg:gap-4">
        <div className="max-w-[550px] center">
          <p className="text-dark-grey mb-1">Preview</p>
          <div className="w-full aspect-video rounded-lg bg-grey mt-4">
            {banner && <img src={banner} alt="Banner" />}
          </div>
          <h1 className="text-4xl font-medium mt-2 leading-tight line-clamp-2">
            {title}
          </h1>
          <p className="text-dark-grey mb-2 mt-9">Category</p>
          <CategorySelector
            selectedCategory={category}
            onCategorySelect={handleCategorySelect}
            categories={categories} // Pass categories with keys and display strings
          />{' '}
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
          <p className="mt-1 mb-4 text-white text-right">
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
