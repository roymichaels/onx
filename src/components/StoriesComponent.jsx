import { useContext, useState, useEffect } from 'react';
import { UserContext } from '../App';
import { gun, user } from '../common/gun';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';

const formatTimeAgo = (timestamp) => {
  const now = new Date();
  const then = new Date(timestamp);
  const seconds = Math.floor((now - then) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  return then.toLocaleDateString();
};

const Stories = ({ isAdmin, dataPath = 'FeedStories' }) => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const ref = gun.get(dataPath);
    const temp = [];

    const loadStory = (data) => {
      if (!data || data.deleted || !data.mediaUrl) return;
      temp.push(data);
      const sorted = [...temp].sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      );
      setStories(sorted);
    };

    ref.map().on(loadStory);
    return () => ref.off();
  }, [dataPath]);

  const handleUploadStory = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploading(true);
    for (const file of files) {
      try {
        await validateFileForPinata(file);
        const mediaUrl = await uploadImageToPinata(file);
        const id = Date.now().toString();
        const mediaType = file.type.includes('video') ? 'video' : 'image';

        await gun
          .get(dataPath)
          .get(id)
          .put({
            id,
            uploader: userAuth?.username || 'anon',
            mediaUrl,
            mediaType,
            timestamp: new Date().toISOString(),
          });

        toast.success(`Uploaded ${file.name}`);
      } catch (err) {
        toast.error(err.message);
      }
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleDeleteStory = (id) => {
    if (!window.confirm('Delete story?')) return;
    gun.get(dataPath).get(id).put({ deleted: true });
    setStories((prev) => prev.filter((s) => s.id !== id));
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    const prevIndex = (currentIndex - 1 + stories.length) % stories.length;
    setCurrentIndex(prevIndex);
    setCurrentStory(stories[prevIndex]);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    const nextIndex = (currentIndex + 1) % stories.length;
    setCurrentIndex(nextIndex);
    setCurrentStory(stories[nextIndex]);
  };

  return (
    <div className="flex gap-4 overflow-x-auto items-center px-2">
      {isAdmin && (
        <label className="w-20 h-20 bg-black/10 rounded-full flex items-center justify-center cursor-pointer relative">
          <i
            className={`fi fi-rr-${
              uploading ? 'spinner spin' : 'plus'
            } text-xl`}
          />
          <input
            type="file"
            accept="image/*,video/*"
            onChange={handleUploadStory}
            multiple
            className="hidden"
          />
        </label>
      )}

      {stories.map((story, i) => (
        <div key={story.id} className="flex flex-col items-center">
          <div
            className="w-20 h-20 rounded-full overflow-hidden bg-gray-200 border border-gray-400 cursor-pointer hover:scale-105 transition"
            onClick={() => {
              setCurrentIndex(i);
              setCurrentStory(story);
            }}
          >
            {story.mediaType === 'video' ? (
              <video
                src={story.mediaUrl}
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={story.mediaUrl}
                alt="Story"
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <span className="text-[10px] text-gray-500 mt-1">
            {formatTimeAgo(story.timestamp)}
          </span>
          {isAdmin && (
            <button
              onClick={() => handleDeleteStory(story.id)}
              className="text-red-500 text-xs mt-1"
            >
              Delete
            </button>
          )}
        </div>
      ))}

      {/* Modal */}
      {currentStory && (
        <div
          className="fixed inset-0 z-50 bg-black bg-opacity-80 flex items-center justify-center"
          onClick={() => setCurrentStory(null)}
        >
          <button
            onClick={handlePrev}
            className="absolute left-4 text-white text-4xl"
          >
            ‹
          </button>

          <div
            className="relative w-full max-w-md max-h-[80vh] bg-black rounded-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {currentStory.mediaType === 'video' ? (
              <video
                src={currentStory.mediaUrl}
                autoPlay
                muted
                playsInline
                controls
                className="w-full h-full object-contain rounded"
              />
            ) : (
              <img
                src={currentStory.mediaUrl}
                alt="story"
                className="w-full h-full object-contain rounded"
              />
            )}

            <div className="absolute bottom-2 left-2 text-xs text-white">
              {formatTimeAgo(currentStory.timestamp)}
            </div>
            <button
              className="absolute top-2 right-2 text-white text-2xl"
              onClick={() => setCurrentStory(null)}
            >
              ×
            </button>
          </div>

          <button
            onClick={handleNext}
            className="absolute right-4 text-white text-4xl"
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
};

export default Stories;
