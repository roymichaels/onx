import { useContext, useState, useEffect } from 'react';
import { UserContext } from '../App';
import { user, gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import axios from 'axios';

const formatTimeAgo = (timestamp) => {
  const now = new Date();
  const date = new Date(timestamp);
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay === 0) {
    if (diffHour > 0) return `${diffHour}h ago`;
    if (diffMin > 0) return `${diffMin}m ago`;
    return `Just now`;
  } else if (diffDay === 1) {
    return 'Yesterday';
  } else if (diffDay < 7) {
    return `${diffDay} days ago`;
  } else if (diffDay < 30) {
    const weeks = Math.floor(diffDay / 7);
    return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  } else {
    const months = Math.floor(diffDay / 30);
    return `${months} month${months > 1 ? 's' : ''} ago`;
  }
};

const Stories = ({ isAdmin }) => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);

  useEffect(() => {
    const seen = new Set();
    const loadedStories = [];

    gun
      .get('FeedStories')
      .map()
      .once((story) => {
        if (
          !story ||
          typeof story !== 'object' ||
          story.deleted ||
          !story.id ||
          !story.mediaUrl
        ) {
          return;
        }

        if (!seen.has(story.id)) {
          seen.add(story.id);
          loadedStories.push(story);
        }
      });

    setTimeout(() => {
      const sorted = loadedStories.sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      );
      setStories(sorted);
    }, 400); // slight delay to batch incoming .once() calls
  }, []);

  const handleUploadStory = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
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

      const storyId = `${Date.now()}-${Math.random()}`;
      const mediaUrl = `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
      const uploader = userAuth?.username || 'anonymous';
      const timestamp = new Date().toISOString();
      const mediaType = file.type.startsWith('video') ? 'video' : 'image';

      const newStory = {
        id: storyId,
        uploader,
        mediaUrl,
        mediaType,
        timestamp,
        type: 'feed_story',
      };

      gun
        .get('FeedStories')
        .get(storyId)
        .put(newStory, (ack) => {
          if (ack.err) {
            toast.error('Upload failed');
          } else {
            toast.success('Story uploaded');
          }
        });
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Upload failed');
    }
  };

  const handleDeleteStory = (storyId) => {
    gun
      .get('FeedStories')
      .get(storyId)
      .put({ deleted: true }, () => {
        setStories((prev) => prev.filter((s) => s.id !== storyId));
        toast.success('Story deleted');
      });
  };

  const openStory = (story) => setCurrentStory(story);
  const closeStory = () => setCurrentStory(null);

  return (
    <div className="flex flex-col gap-2 left-0">
      <div className="flex gap-4 overflow-x-auto p-2">
        {isAdmin && (
          <div className="w-16 h-16 rounded-full flex items-center justify-center bg-blue border-2 border-blue-500 cursor-pointer hover:scale-110 hover:bg-blue-200 transition-transform">
            <label htmlFor="upload-story">
              <i className="fi fi-rr-add text-xl text-blue-500"></i>
            </label>
            <input
              id="upload-story"
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadStory}
              className="hidden"
            />
          </div>
        )}

        {stories.map((story) => (
          <div key={story.id} className="flex flex-col items-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center bg-gray-200 border-2 border-gray-300 cursor-pointer relative hover:scale-110 hover:shadow-lg transition-transform"
              onClick={() => openStory(story)}
            >
              {story.mediaType === 'video' ? (
                <video
                  src={story.mediaUrl}
                  className="w-full h-full object-cover rounded-full"
                  muted
                />
              ) : (
                <img
                  src={story.mediaUrl}
                  alt="Story"
                  className="w-full h-full object-cover rounded-full"
                />
              )}
              {isAdmin && (
                <button
                  className="absolute -top-3 -right-3 text-red rounded-full w-6 h-6 flex items-center justify-center font-bold text-xl"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteStory(story.id);
                  }}
                >
                  &times;
                </button>
              )}
            </div>
            <p className="text-[10px] text-gray-600 mt-1">
              {formatTimeAgo(story.timestamp)}
            </p>
          </div>
        ))}
      </div>

      {currentStory && (
        <div
          className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-80 flex items-center justify-center z-50"
          onClick={closeStory}
        >
          <div
            className="relative bg-white p-4 rounded-lg max-w-[90%] max-h-[90%] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-white text-2xl hover:text-red-500"
              onClick={closeStory}
            >
              &times;
            </button>
            {currentStory.mediaType === 'video' ? (
              <video
                src={currentStory.mediaUrl}
                className="max-w-full max-h-full rounded-lg"
                controls
                autoPlay
              />
            ) : (
              <img
                src={currentStory.mediaUrl}
                className="max-w-full max-h-full rounded-lg"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Stories;
