// src/components/PostEditModal.jsx
import { useState, useEffect, useContext } from 'react';
import { toast } from 'react-hot-toast';
import { gun } from '../common/gun';
import { UserContext } from '../App';
import { uploadImageToPinata } from '../common/pinata';
import CategorySelector from './CategorySelector';
import { nanoid } from 'nanoid';
import { useNavigate } from 'react-router-dom';

export default function PostEditModal({ post = {}, onClose, onSave }) {
  const { userAuth } = useContext(UserContext);
  const navigate = useNavigate();
  const isEditing = Boolean(post.post_id);

  const [formData, setFormData] = useState({
    title: post.title || '',
    caption: post.caption || '',
    category: post.category || '',
    strainType: post.strainType || '',
    banner: Array.isArray(post.banner)
      ? post.banner
      : post.banner
      ? [post.banner]
      : [],
  });
  const [categories, setCategories] = useState([]);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    const seen = new Set();
    gun
      .get('categories')
      .map()
      .on((c) => {
        if (c?.key && !seen.has(c.key)) {
          seen.add(c.key);
          setCategories((arr) => [...arr, c]);
        }
      });
  }, []);

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const tid = toast.loading('Uploading image…');
    try {
      const url = await uploadImageToPinata(file);
      setFormData((f) => ({ ...f, banner: [{ url, isVideo: false }] }));
      toast.success('Image uploaded!', { id: tid });
    } catch {
      toast.error('Upload failed', { id: tid });
    }
  };
  const removeBanner = () => setFormData((f) => ({ ...f, banner: [] }));

  const handlePublish = async () => {
    if (isPublishing) return;
    if (!userAuth?.access_token) return toast.error('Sign-in required');
    if (!formData.title.trim()) return toast.error('Title is required');
    if (!formData.caption.trim()) return toast.error('Caption is required');
    if (!formData.category) return toast.error('Category is required');
    if (!formData.banner.length) return toast.error('Please upload one image');

    setIsPublishing(true);
    const postID = isEditing ? post.post_id : nanoid();
    const now = new Date().toISOString();
    const postData = {
      post_id: postID,
      type: 'post',
      title: formData.title.trim(),
      caption: formData.caption.trim(),
      banner: JSON.stringify(formData.banner),
      category: formData.category,
      strainType: formData.strainType,
      authorPub: userAuth.access_token,
      authorUsername: userAuth.username,
      createdAt: isEditing ? post.createdAt : now,
      updatedAt: now,
      isUserVerified: userAuth.isVerified || false,
    };

    try {
      // write post
      await new Promise((res, rej) =>
        gun
          .get('post')
          .get(postID)
          .put(postData, (ack) => (ack.err ? rej(ack.err) : res()))
      );
      // index in feed
      const rawUrls = formData.banner.map((m) => m.url);
      await new Promise((res, rej) =>
        gun
          .get('feedposts')
          .get(postID)
          .put(
            {
              post_id: postID,
              title: postData.title,
              caption: postData.caption,
              banner: JSON.stringify(rawUrls),
              category: postData.category,
              createdAt: postData.createdAt,
              uploader: postData.authorUsername,
            },
            (ack) => (ack.err ? rej(ack.err) : res())
          )
      );
      // link to user
      if (!isEditing) {
        await new Promise((res, rej) =>
          gun
            .get('user')
            .get(userAuth.access_token)
            .get('posts')
            .set({ post_id: postID }, (ack) => (ack.err ? rej(ack.err) : res()))
        );
      }

      toast.success(isEditing ? 'Updated!' : 'Published!');
      onSave({ ...postData, banner: formData.banner });
      navigate(`/post/${postID}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to publish');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-center items-center p-4">
      <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-lg shadow overflow-hidden flex flex-col">
        {/* scrollable area */}
        <div className="overflow-auto flex-1">
          {/* upload / preview */}
          <div className="p-4 border-b">
            {formData.banner.length ? (
              <div className="relative">
                <img
                  src={formData.banner[0].url}
                  alt="Banner"
                  className="w-full h-40 object-cover rounded"
                />
                <button
                  onClick={removeBanner}
                  className="absolute top-2 right-2 bg-black bg-opacity-50 text-white rounded-full p-1"
                >
                  ×
                </button>
              </div>
            ) : (
              <label
                htmlFor="media-upload"
                className="w-full h-40 border-2 border-dashed rounded flex flex-col items-center justify-center cursor-pointer"
              >
                <div className="text-4xl">＋</div>
                <div>Upload one image</div>
              </label>
            )}
            <input
              id="media-upload"
              type="file"
              accept="image/*"
              onChange={handleBannerUpload}
              className="hidden"
            />
          </div>

          {/* form */}
          <div className="p-4 space-y-3">
            <h2 className="text-2xl font-bold">
              {isEditing ? 'Edit Post' : 'Create Post'}
            </h2>
            <input
              value={formData.title}
              onChange={(e) =>
                setFormData((f) => ({ ...f, title: e.target.value }))
              }
              placeholder="Title"
              className="w-full border rounded px-3 py-2"
            />
            <textarea
              value={formData.caption}
              onChange={(e) =>
                setFormData((f) => ({ ...f, caption: e.target.value }))
              }
              placeholder="Caption…"
              className="w-full border rounded px-3 py-2 h-24"
            />
            <CategorySelector
              categories={categories}
              selectedCategory={formData.category}
              setSelectedCategory={(c) =>
                setFormData((f) => ({ ...f, category: c }))
              }
            />
            <select
              value={formData.strainType}
              onChange={(e) =>
                setFormData((f) => ({ ...f, strainType: e.target.value }))
              }
              className="w-full border rounded px-3 py-2"
            >
              <option value="">Strain type (optional)</option>
              <option value="indica">Indica</option>
              <option value="sativa">Sativa</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>

        {/* footer */}
        <div className="flex justify-end gap-2 p-4 border-t">
          <button
            onClick={onClose}
            disabled={isPublishing}
            className="px-4 py-2 border rounded"
          >
            Cancel
          </button>
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="px-4 py-2 bg-black text-white rounded"
          >
            {isPublishing ? 'Publishing…' : isEditing ? 'Update' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}
