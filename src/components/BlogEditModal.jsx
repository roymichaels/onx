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
    if (!title.trim()) return toast.error('Title is required');
    if (!banner) return toast.error('Banner is required');

    const blogID = isEditing ? blog.blog_id : nanoid();
    const blogRef = gun.get(`blog/${blogID}`);

    const editorData = await editorRef.current.save();
    const cleanBlocks = editorData.blocks.filter(
      (b) => b?.type && typeof b.data === 'object'
    );

    const blogMeta = {
      blog_id: blogID,
      title,
      des,
      banner,
      tags,
      category,
      createdAt: isEditing ? blog.createdAt : new Date().toISOString(),
      authorUsername: blog.authorUsername || user.is?.alias || '',
      authorPub: blog.authorPub || user.is?.pub || '',
    };

    // Save metadata
    blogRef.put(blogMeta);

    // Save tags
    tags.forEach((tag) => {
      if (tag?.trim()) blogRef.get('tags').set(tag.trim());
    });

    // Clear and save blocks
    blogRef
      .get('blocks')
      .map()
      .once((_, key) => {
        blogRef.get('blocks').get(key).put(null);
      });
    cleanBlocks.forEach((block, i) => {
      blogRef.get('blocks').get(`${i}`).put({
        type: block.type,
        data: block.data,
        order: i,
      });
    });

    // Create-mode only: link to user
    if (!isEditing) {
      const userRef = gun.get(`user/${user.is?.pub}`);
      userRef.get('posts').set(blogRef);
      blogRef.get('author').put(userRef);
    }

    toast.success(isEditing ? 'Post updated' : 'Post created');
    onSave({ ...blogMeta, blocks: cleanBlocks });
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
