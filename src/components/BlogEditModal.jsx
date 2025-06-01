import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { gun, fetchBlog, user } from '../common/gun';
import EditorJS from '@editorjs/editorjs';
import { tools } from './tools.component';
import { uploadImageToPinata } from '../common/pinata';
import CategorySelector from './CategorySelector';
import { nanoid } from 'nanoid';
import BlogPostStories from './BlogPostStories';
import { useNavigate } from 'react-router-dom';

const BlogEditModal = ({ blog = {}, onClose, onSave }) => {
  const navigate = useNavigate();
  const isEditing = !!blog.blog_id;
  const [isPublishing, setIsPublishing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [formData, setFormData] = useState({
    title: blog.title || '',
    des: blog.des || '',
    category: blog.category || '',
    banner: blog.banner || '',
    tags: blog.tags || [],
    blocks: blog.blocks || [],
  });
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState([]);
  const editorRef = useRef(null);
  const editorContainerRef = useRef(null);

  useEffect(() => {
    const loadCategories = () => {
      gun
        .get('categories')
        .map()
        .once((cat) => {
          if (cat?.key && !categories.find((c) => c.key === cat.key)) {
            setCategories((prev) => [...prev, cat]);
          }
        });
    };

    loadCategories();

    if (isEditing) {
      fetchBlog(blog.blog_id, (data) => {
        if (data) {
          setFormData({
            title: data.title || '',
            des: data.des || '',
            banner: data.banner?.[0]?.url || data.banner || '',
            tags: data.tags || [],
            category: data.category || '',
            blocks: data.blocks || [],
          });
        }
      });
    }
  }, [blog.blog_id, isEditing]);

  useEffect(() => {
    if (!editorRef.current && editorContainerRef.current) {
      const initializeEditor = async () => {
        try {
          editorRef.current = new EditorJS({
            holder: editorContainerRef.current,
            tools,
            data: { blocks: formData.blocks },
            placeholder: 'Start writing your content...',
            onChange: async () => {
              try {
                const data = await editorRef.current.save();
                setFormData((prev) => ({ ...prev, blocks: data.blocks }));
              } catch (err) {
                console.error('Editor save error:', err);
              }
            },
          });

          await editorRef.current.isReady;
        } catch (err) {
          console.error('Editor initialization error:', err);
          toast.error('Failed to initialize editor');
        }
      };

      initializeEditor();
    }

    return () => {
      if (editorRef.current?.destroy) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
    };
  }, []);

  const updateProgress = (value) => {
    setProgress(value);
    return new Promise((resolve) => setTimeout(resolve, 100)); // Smooth transitions
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const loadingToast = toast.loading('Uploading banner...');
    try {
      const url = await uploadImageToPinata(file);
      if (url) {
        setFormData((prev) => ({ ...prev, banner: url }));
        toast.success('Banner uploaded successfully');
      }
    } catch (error) {
      console.error('Banner upload failed:', error);
      toast.error('Failed to upload banner');
    } finally {
      toast.dismiss(loadingToast);
    }
  };

  const handlePublish = async () => {
    if (isPublishing) return;
    setIsPublishing(true);
    setProgress(0);
    setUploadStatus('Starting...');

    try {
      // Step 1: Username check - 5%
      setUploadStatus('Checking credentials...');
      const alias = await new Promise((resolve) =>
        user.get('alias').once(resolve)
      );
      if (!alias || typeof alias !== 'string')
        throw new Error('Missing or invalid username');
      await updateProgress(5);

      // Step 2: Validation - 10%
      setUploadStatus('Validating inputs...');
      if (!user.is) throw new Error('Please sign in first');
      if (!formData.title.trim()) throw new Error('Title is required');
      if (!formData.banner) throw new Error('Banner is required');
      if (!formData.des.trim()) throw new Error('Description is required');
      if (!formData.category) throw new Error('Category is required');
      await updateProgress(10);

      // Step 3: Editor content - 15%
      setUploadStatus('Getting editor content...');
      const editorData = await editorRef.current.save();
      if (!editorData.blocks.length) throw new Error('Content is required');
      await updateProgress(15);

      // Step 4: Clean blocks - 20%
      setUploadStatus('Processing content blocks...');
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
      await updateProgress(20);

      // Step 5: Blog ID and metadata prep - 25%
      setUploadStatus('Preparing metadata...');
      const blogID = isEditing ? blog.blog_id : nanoid();
      const blogRef = gun.get(`blog/${blogID}`);
      const blogMeta = {
        blog_id: blogID,
        type: 'article',
        title: formData.title.trim(),
        banner: formData.banner,
        des: formData.des.trim(),
        createdAt: isEditing ? blog.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        authorUsername: alias,
        authorPub: user.is.pub,
        category: formData.category.trim(),
        activity: blog.activity || {
          total_likes: 0,
          total_comments: 0,
          total_reads: 0,
        },
        blockCount: cleanBlocks.length,
      };
      await updateProgress(25);

      // Step 6: Save metadata - 35%
      setUploadStatus('Saving metadata...');
      await new Promise((resolve, reject) => {
        blogRef.put(blogMeta, (ack) => {
          if (ack.err) reject(new Error(ack.err));
          else resolve();
        });
      });
      await updateProgress(35);

      // Step 7: Save tags - 45%
      setUploadStatus('Saving tags...');
      const tagPromises = formData.tags.map((tag, i) => {
        if (tag?.trim()) {
          return new Promise((resolve) => {
            blogRef.get('tags').get(`tag-${i}`).put(tag.trim(), resolve);
          });
        }
        return Promise.resolve();
      });
      await Promise.all(tagPromises);
      await updateProgress(45);

      // Step 8: Save blocks - 45% to 90%
      setUploadStatus('Saving content blocks...');
      let completedBlocks = 0;
      const totalBlocks = cleanBlocks.length;
      const blockPromises = cleanBlocks.map((block, i) => {
        return new Promise((resolve) => {
          blogRef
            .get('blocks')
            .get(`block-${i}`)
            .put(block, (ack) => {
              completedBlocks++;
              const blockProgress = Math.floor(
                45 + (completedBlocks / totalBlocks) * 45
              );
              console.log(
                `Block ${completedBlocks}/${totalBlocks} saved, progress: ${blockProgress}%`
              );
              updateProgress(blockProgress);
              setUploadStatus(`Saving block ${completedBlocks}/${totalBlocks}`);
              resolve(ack);
            });
        });
      });
      await Promise.all(blockPromises);

      // Step 9: Link to user profile - 90% to 95%
      if (!isEditing) {
        setUploadStatus('Linking to profile...');
        await updateProgress(92);

        const userRef = gun.get(`user/${user.is.pub}`);
        await new Promise((resolve) => {
          blogRef.get('author').put(
            {
              pub: user.is.pub,
              alias: user.is.alias,
            },
            resolve
          );
        });
        await updateProgress(95);
      }

      // Step 10: Final steps - 95% to 100%
      setUploadStatus('Completing...');
      toast.success(isEditing ? 'Post updated!' : 'Post published!');
      onSave({ ...blogMeta, blocks: cleanBlocks });
      await updateProgress(100);

      // Add a small delay before navigation
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Navigate
      navigate(`/blog/${blogID}`);
    } catch (error) {
      console.error('Publishing error:', error);
      toast.error(error.message || 'Failed to publish');
    } finally {
      setIsPublishing(false);
    }
  };
  const handleTagAdd = () => {
    const clean = tagInput.trim();
    if (clean && !formData.tags.includes(clean)) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, clean],
      }));
      setTagInput('');
    }
  };

  const handleTagRemove = (index) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2">
      <div className="bg-white w-full max-w-[750px] rounded-2xl shadow-xl flex flex-col max-h-[95vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-4">
          <h2 className="text-2xl font-bold">
            {isEditing ? 'Edit Post' : 'Create Post'}
          </h2>
          <button
            className="text-xl hover:text-gray-500 transition-colors"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-2">
          <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
            <div
              className="bg-black h-2 rounded-full transition-all duration-300"
              style={{
                width: `${progress}%`,
                opacity: isPublishing ? 1 : 0,
              }}
            />
          </div>
          {isPublishing && uploadStatus && (
            <p className="text-xs text-gray-600 text-center">{uploadStatus}</p>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 px-6 py-4 overflow-y-auto space-y-4">
          {/* Banner Upload */}
          <div className="w-28 h-28 mx-auto relative border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 transition-colors">
            {formData.banner ? (
              <img
                src={formData.banner}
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
              disabled={isPublishing}
            />
          </div>

          {/* Title & Description */}
          <input
            className="input-box w-full text-sm"
            placeholder="Title"
            value={formData.title}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, title: e.target.value }))
            }
            disabled={isPublishing}
          />
          <textarea
            className="input-box w-full text-sm resize-none"
            rows={2}
            placeholder="Short description"
            value={formData.des}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, des: e.target.value }))
            }
            disabled={isPublishing}
          />

          {/* Category */}
          <div className="w-full">
            <p className="text-sm font-semibold mb-1">Category</p>
            <CategorySelector
              categories={categories}
              selectedCategory={formData.category}
              setSelectedCategory={(category) =>
                setFormData((prev) => ({ ...prev, category }))
              }
              isAdmin={true}
              disabled={isPublishing}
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleTagAdd();
                  }
                }}
                disabled={isPublishing}
              />
              <button
                onClick={handleTagAdd}
                className="bg-black text-white text-sm px-3 rounded hover:bg-gray-800 disabled:opacity-50"
                disabled={isPublishing}
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag, i) => (
                <span
                  key={i}
                  className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
                >
                  #{tag}
                  <button
                    onClick={() => handleTagRemove(i)}
                    className="hover:text-red-500 disabled:opacity-50"
                    disabled={isPublishing}
                  >
                    ×
                  </button>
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
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-6 py-4 border-t">
          <button
            onClick={onClose}
            className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50"
            disabled={isPublishing}
          >
            Cancel
          </button>
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="bg-black text-white text-sm px-4 py-2 rounded hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            {isPublishing
              ? `Publishing ${progress}%`
              : isEditing
              ? 'Update'
              : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BlogEditModal;
