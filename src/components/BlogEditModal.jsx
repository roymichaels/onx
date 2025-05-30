import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { gun, fetchBlog, user } from '../common/gun';
import EditorJS from '@editorjs/editorjs';
import { tools } from './tools.component';
import { uploadImageToPinata } from '../common/pinata';
import CategorySelector from './CategorySelector';
import { nanoid } from 'nanoid';

const BlogEditModal = ({ blog = {}, onClose, onSave }) => {
  const isEditing = !!blog.blog_id;
  const [title, setTitle] = useState('');
  const [des, setDes] = useState('');
  const [category, setCategory] = useState('');
  const [banner, setBanner] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const editorRef = useRef(null);
  const editorContainerRef = useRef(null);

  // Load categories + fetch blog data if editing
  useEffect(() => {
    gun
      .get('categories')
      .map()
      .once((cat) => {
        if (cat?.key) {
          setCategories((prev) =>
            prev.find((c) => c.key === cat.key) ? prev : [...prev, cat]
          );
        }
      });

    if (isEditing) {
      fetchBlog(blog.blog_id, (data) => {
        setTitle(data.title || '');
        setDes(data.des || '');
        setBanner(data.banner?.[0]?.url || data.banner || '');
        setTags(data.tags || []);
        setBlocks(data.blocks || []);
        setCategory(data.category || '');
      });
    }
  }, [blog.blog_id]);

  // Initialize EditorJS
  useEffect(() => {
    if (!editorRef.current && editorContainerRef.current) {
      editorRef.current = new EditorJS({
        holder: editorContainerRef.current,
        tools,
        data: { blocks },
        onReady: () => {},
      });
    }
    return () => {
      if (editorRef.current?.destroy) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
    };
  }, [blocks]);

  // Save logic (Create or Update)
  const handleSave = async () => {
    const alias = await new Promise((resolve) =>
      user.get('alias').once(resolve)
    );
    if (!alias || typeof alias !== 'string')
      return toast.error('Missing or invalid username.');
    if (!title.trim()) return toast.error('Title is required');
    if (!banner) return toast.error('Banner is required');

    const editorData = await editorRef.current.save();
    const cleanBlocks = editorData.blocks.reduce((acc, block, i) => {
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

    if (cleanBlocks.length === 0) return toast.error('Nothing valid to save.');
    if (!category || typeof category !== 'string')
      return toast.error('Invalid category selected.');

    const blogID = isEditing ? blog.blog_id : nanoid();
    const blogRef = gun.get(`blog/${blogID}`);
    const blogMeta = {
      blog_id: blogID,
      type: 'article',
      title,
      banner,
      des,
      createdAt: isEditing ? blog.createdAt : new Date().toISOString(),
      authorUsername: blog.authorUsername || alias,
      category: category.trim().toLowerCase(),
      activity: { total_likes: 0, total_comments: 0, total_reads: 0 },
      blockCount: cleanBlocks.length,
    };

    try {
      blogRef.put(blogMeta);

      tags.forEach((tag, i) => {
        if (tag?.trim()) blogRef.get('tags').get(`${i}`).put(tag.trim());
      });

      cleanBlocks.forEach((block, i) => {
        blogRef.get('blocks').get(`${i}`).put(block);
      });

      if (!isEditing) {
        const userRef = gun.get(`user/${user.is?.pub}`);
        userRef.get('posts').set(blogRef);
        blogRef.get('author').put(userRef);
      }

      toast.success(isEditing ? 'Post updated!' : 'Post created!');
      onSave({ ...blogMeta, blocks: cleanBlocks });
      onClose();
    } catch (error) {
      console.error('Error saving blog:', error);
      toast.error('Failed to save. Please try again.');
    }
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImageToPinata(file);
    if (url) setBanner(url);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim();
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setTagInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2">
      <div className="bg-white w-full max-w-[750px] rounded-2xl shadow-xl flex flex-col max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-4">
          <h2 className="text-2xl font-bold">
            {isEditing ? 'Edit Post' : 'Create Post'}
          </h2>
          <button className="text-xl" onClick={onClose}>
            ×
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 px-6 py-4 overflow-y-auto space-y-4">
          <div className="w-28 h-28 mx-auto relative border border-gray-200 rounded-xl overflow-hidden">
            {banner ? (
              <img
                src={banner}
                alt="Banner"
                className="object-cover w-full h-full"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <i className="fi fi-rr-image text-3xl"></i>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleBannerUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>

          <input
            className="input-box w-full text-sm"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="input-box w-full text-sm resize-none"
            rows={2}
            placeholder="Short description"
            value={des}
            onChange={(e) => setDes(e.target.value)}
          />

          {/* Category */}
          <div className="w-full">
            <p className="text-sm font-semibold mb-1">Category</p>
            <CategorySelector
              categories={categories}
              selectedCategory={category}
              setSelectedCategory={setCategory}
              isAdmin={true}
            />
          </div>

          {/* Tags */}
          <div>
            <div className="flex gap-2 mb-2">
              <input
                className="input-box flex-1 text-sm"
                placeholder="Add tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
              <button
                onClick={handleAddTag}
                className="bg-black text-white text-sm px-3 rounded"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Editor */}
          <div>
            <label className="text-sm font-medium">Content</label>
            <div
              ref={editorContainerRef}
              className="border border-gray-300 rounded p-2 min-h-[200px]"
            ></div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-6 py-4 border-t">
          <button onClick={onClose} className="text-sm text-gray-500">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="bg-black text-white text-sm px-4 py-2 rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default BlogEditModal;
