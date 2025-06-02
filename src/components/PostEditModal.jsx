import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { gun, user } from '../common/gun';
import { uploadImageToPinata } from '../common/pinata';
import CategorySelector from './CategorySelector';
import { nanoid } from 'nanoid';
import { useNavigate } from 'react-router-dom';

const PostEditModal = ({ post = {}, onClose, onSave }) => {
  const navigate = useNavigate();
  const isEditing = !!post.post_id;
  const [isPublishing, setIsPublishing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [formData, setFormData] = useState({
    title: post?.title || '',
    caption: post?.caption || '',
    category: post?.category || '',
    strainType: post?.strainType || '', // Add strain type
    banner: Array.isArray(post?.banner)
      ? post.banner[0]?.url
      : post?.banner || '',
    tags: Array.isArray(post?.tags) ? post.tags : [],
  });
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState([]);

  const strainTypes = [
    { value: '', label: 'Select strain type (optional)' },
    { value: 'indica', label: 'Indica' },
    { value: 'sativa', label: 'Sativa' },
    { value: 'hybrid', label: 'Hybrid' },
  ];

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
  }, []);

  const updateProgress = (value) => {
    return new Promise((resolve) => {
      setProgress(value);
      // Use double RAF for reliable UI updates
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(resolve, 100);
        });
      });
    });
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

  const handleStrainTypeChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      strainType: e.target.value,
    }));
  };

  const handlePublish = async () => {
    if (isPublishing) return;
    setIsPublishing(true);
    setProgress(0);
    setUploadStatus('Starting...');

    try {
      // Validation checks
      if (!user.is) throw new Error('Please sign in first');
      if (!formData.title.trim()) throw new Error('Title is required');
      if (!formData.caption.trim()) throw new Error('Content is required');
      if (!formData.banner) throw new Error('Photo or video is required');
      if (!formData.category) throw new Error('Category is required');

      await updateProgress(20);

      // Prepare post data
      const postID = isEditing ? post.post_id : nanoid();
      const postRef = gun.get(`post/${postID}`);

      const postData = {
        post_id: postID,
        type: 'post',
        title: formData.title.trim(),
        caption: formData.caption.trim(),
        banner: formData.banner,
        category: formData.category,
        strainType: formData.strainType, // Add strain type
        authorPub: '@TheCongress', // Hardcoded congress user
        authorUsername: 'הקונגרס הציוני', // Add display name
        createdAt: isEditing ? post.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isUserVerified: user.is?.verified || false, // Add verification status
      };

      await updateProgress(40);

      // Save main data with retries
      setUploadStatus('Saving post...');
      let retries = 3;
      while (retries > 0) {
        try {
          // First, try to put the data
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(new Error('Timeout')),
              30000
            );
            postRef.put(postData, (ack) => {
              clearTimeout(timeout);
              if (ack.err) reject(new Error(ack.err));
              else resolve(ack);
            });
          });

          // Link under the global post set
          gun.get('feedposts').get(postID).put({ post_id: postID });
          // Verify the data was saved by reading it back
          const savedData = await new Promise((resolve) => {
            postRef.once((data) => resolve(data));
          });

          if (savedData && savedData.post_id === postID) {
            break; // Data was saved successfully
          }

          throw new Error('Data verification failed');
        } catch (error) {
          retries--;
          if (retries === 0) throw error;
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }

      await updateProgress(60);

      // Save tags
      if (Array.isArray(formData.tags) && formData.tags.length > 0) {
        setUploadStatus('Saving tags...');
        const tagsRef = postRef.get('tags');

        // Clear existing tags if editing
        if (isEditing) {
          await new Promise((resolve) => {
            tagsRef.map().once((_, key) => {
              tagsRef.get(key).put(null);
            });
            setTimeout(resolve, 1000);
          });
        }

        // Save new tags with verification
        await Promise.all(
          formData.tags.map((tag, i) =>
            tag?.trim()
              ? new Promise((resolve, reject) => {
                  const timeout = setTimeout(
                    () => reject(new Error('Tag timeout')),
                    15000
                  );
                  tagsRef.get(`tag-${i}`).put(tag.trim(), (ack) => {
                    clearTimeout(timeout);
                    if (ack.err) reject(new Error(ack.err));
                    else resolve();
                  });
                })
              : Promise.resolve()
          )
        );
      }

      await updateProgress(80);

      // Link to user profile
      if (!isEditing) {
        setUploadStatus('Finalizing...');
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error('Profile link timeout')),
            15000
          );
          gun
            .get(`user/${user.is.pub}/posts`)
            .set({ post_id: postID }, (ack) => {
              clearTimeout(timeout);
              if (ack.err) reject(new Error(ack.err));
              else resolve();
            });
        });
      }

      await updateProgress(100);

      toast.success(isEditing ? 'Post updated!' : 'Post published!');
      onSave({ ...postData, tags: formData.tags || [] });

      await new Promise((resolve) => setTimeout(resolve, 1000));
      navigate(`/post/${postID}`);
    } catch (error) {
      console.error('Publishing error:', error);
      toast.error(error.message || 'Failed to publish');
      setProgress(0);
    } finally {
      setIsPublishing(false);
      setUploadStatus('');
    }
  };

  const handleCaption = (e) => {
    const text = e.target.value;
    setFormData((prev) => ({
      ...prev,
      caption: text,
    }));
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
        <div className="flex-1 p-4 overflow-y-auto">
          {/* Title input - New */}
          <div className="mb-4">
            <input
              type="text"
              className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:border-gray-300"
              placeholder="Post title..."
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              disabled={isPublishing}
            />
          </div>

          {/* Strain Type Dropdown - New */}
          <div className="mb-4">
            <select
              className="w-full p-3 border border-gray-200 rounded-lg focus:outline-none focus:border-gray-300"
              value={formData.strainType}
              onChange={handleStrainTypeChange}
              disabled={isPublishing}
            >
              {strainTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full h-64 aspect-square mb-4 relative border-2 border-dashed border-gray-300 rounded-lg overflow-hidden hover:border-gray-400 transition-colors cursor-pointer z-20">
            {/* Instagram-style Banner Upload */}
            <label htmlFor="banner-upload">
              {formData.banner ? (
                <img
                  src={formData.banner}
                  alt="Post"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                  <i className="fi fi-rr-picture text-4xl mb-2"></i>
                  <p className="text-sm">Click to upload photo or video</p>
                  <p className="text-xs mt-1">Tap anywhere to select</p>
                </div>
              )}
            </label>
            <input
              id="banner-upload"
              type="file"
              accept="image/*,video/*"
              onChange={handleBannerUpload}
              className="hidden"
            />
          </div>

          {/* Caption textarea - Update placeholder */}
          {/* Caption textarea - with RTL support + bold/links hinting */}
          <div className="mb-4">
            <textarea
              dir="rtl" // 👈 מאפשר עברית תקינה
              className="w-full min-h-[140px] p-3 border border-gray-200 rounded-lg resize-y focus:outline-none focus:border-gray-300 font-sans leading-relaxed whitespace-pre-wrap"
              placeholder="כתוב כאן את תוכן הפוסט... אפשר להשתמש גם בהדגשות כמו **טקסט מודגש** או [לינק](https://example.com)"
              value={formData.caption}
              onChange={handleCaption}
              disabled={isPublishing}
            />
          </div>

          {/* Category Selection */}
          <div
            className="relative z-10 mb-4"
            onClick={(e) => e.stopPropagation()}
          >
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

export default PostEditModal;
