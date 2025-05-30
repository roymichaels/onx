import { useState, useEffect } from 'react';
import { gun, user } from '../common/gun';
import { toast } from 'react-hot-toast';
import axios from 'axios';
import { nanoid } from 'nanoid';

const BlogPostStories = ({ blogId }) => {
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);

  useEffect(() => {
    const ref = gun.get(`blog/${blogId}/stories`);
    const loaded = [];

    ref.map().once((story) => {
      if (!story || story.deleted) return;
      loaded.push(story);
    });

    setTimeout(() => {
      loaded.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setStories(loaded);
    }, 300);
  }, [blogId]);

  const handleUploadStory = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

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

    const mediaUrl = `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
    const storyId = nanoid();
    const mediaType = file.type.startsWith('video') ? 'video' : 'image';
    const timestamp = new Date().toISOString();
    const uploader = user.is?.alias || 'anon';

    const newStory = {
      id: storyId,
      mediaUrl,
      mediaType,
      timestamp,
      uploader,
    };

    gun.get(`blog/${blogId}/stories`).get(storyId).put(newStory);
    setStories((prev) => [newStory, ...prev]);
    toast.success('Story uploaded');
  };

  return (
    <div className="w-full py-4">
      <div className="flex gap-3 overflow-x-auto p-2">
        <label className="w-16 h-16 flex items-center justify-center bg-blue-100 rounded-full cursor-pointer">
          <i className="fi fi-rr-add text-blue-500 text-xl"></i>
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleUploadStory}
            className="hidden"
          />
        </label>

        {stories.map((story) => (
          <div
            key={story.id}
            className="relative w-16 h-16 rounded-full overflow-hidden cursor-pointer hover:scale-105 transition"
            onClick={() => setCurrentStory(story)}
          >
            {story.mediaType === 'video' ? (
              <video
                src={story.mediaUrl}
                className="w-full h-full object-cover"
                muted
              />
            ) : (
              <img
                src={story.mediaUrl}
                className="w-full h-full object-cover"
                alt="story"
              />
            )}
          </div>
        ))}
      </div>
      {currentStory && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center"
          onClick={() => setCurrentStory(null)}
        >
          <div
            className="bg-white max-w-[90%] max-h-[90%] p-4 rounded-lg relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setCurrentStory(null)}
              className="absolute top-2 right-2 text-black text-xl"
            >
              ×
            </button>

            {currentStory.mediaType === 'video' ? (
              <video
                src={currentStory.mediaUrl}
                controls
                autoPlay
                className="max-w-full max-h-[80vh] rounded"
              />
            ) : (
              <img
                src={currentStory.mediaUrl}
                alt="story"
                className="max-w-full max-h-[80vh] rounded"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogPostStories;
