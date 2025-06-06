import { useContext, useState, useEffect } from 'react';
import { UserContext } from '../App';
import { user, gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';

const formatTimeAgo = (timestamp) => {
  const now = new Date();
  const date = new Date(timestamp);
  const diff = now - date;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hour = Math.floor(min / 60);
  const day = Math.floor(hour / 24);

  if (day === 0)
    return hour > 0 ? `${hour}h ago` : min > 0 ? `${min}m ago` : 'Just now';
  if (day === 1) return 'Yesterday';
  if (day < 7) return `${day} days ago`;
  if (day < 30) return `${Math.floor(day / 7)}w ago`;
  return `${Math.floor(day / 30)}mo ago`;
};

const Stories = ({ isAdmin, dataPath = 'FeedStories' }) => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    const ref = gun.get(dataPath);
    const seen = new Set();
    const temp = [];

    const handleStory = (story) => {
      if (
        !story ||
        typeof story !== 'object' ||
        story.deleted ||
        !story.id ||
        !story.mediaUrl ||
        seen.has(story.id)
      )
        return;
      seen.add(story.id);
      temp.push(story);
      setStories(
        [...temp].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      );
    };

    ref.map().on(handleStory);
    return () => ref.off();
  }, [dataPath]);

  const handleUploadStory = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || isUploading) return;

    setIsUploading(true);
    setUploadProgress(0);

    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      try {
        setUploadProgress(Math.round((index / files.length) * 100));
        await validateFileForPinata(file);
        const mediaUrl = await uploadImageToPinata(file);
        const storyId = `${Date.now()}-${Math.random()}`;
        const mediaType = file.type.includes('video') ? 'video' : 'image';

        await gun
          .get(dataPath)
          .get(storyId)
          .put({
            id: storyId,
            uploader: userAuth?.username || 'anonymous',
            mediaUrl,
            mediaType,
            timestamp: new Date().toISOString(),
          });

        toast.success(`Uploaded ${file.name}`);
      } catch (err) {
        toast.error(`Failed ${file.name}: ${err.message}`);
      }
    }

    setIsUploading(false);
    setUploadProgress(100);
    e.target.value = '';
  };

  const handleDeleteStory = (storyId) => {
    gun
      .get(dataPath)
      .get(storyId)
      .put({ deleted: true }, () => {
        setStories((prev) => prev.filter((s) => s.id !== storyId));
        toast.success('Story deleted');
      });
  };

  const handlePrevStory = (e) => {
    e.stopPropagation();
    const newIndex = currentIndex > 0 ? currentIndex - 1 : stories.length - 1;
    setCurrentIndex(newIndex);
    setCurrentStory(stories[newIndex]);
  };

  const handleNextStory = (e) => {
    e.stopPropagation();
    const newIndex = currentIndex < stories.length - 1 ? currentIndex + 1 : 0;
    setCurrentIndex(newIndex);
    setCurrentStory(stories[newIndex]);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-4 overflow-x-auto p-2">
        {isAdmin && (
          <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center">
            <label htmlFor="upload-story" className="cursor-pointer">
              <i
                className={`fi fi-rr-${
                  isUploading ? 'spinner spin' : 'add'
                } text-blue-600 text-xl`}
              ></i>
            </label>
            <input
              id="upload-story"
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadStory}
              multiple
              disabled={isUploading}
              className="hidden"
            />
          </div>
        )}

        {stories.length === 0 && (
          <div className="text-sm text-gray-400 animate-pulse">Loading…</div>
        )}

        {stories.map((story, i) => (
          <div key={story.id} className="flex flex-col items-center">
            <div
              className="w-20 h-20 rounded-full bg-gray-200 overflow-hidden border-2 border-gray-300 relative hover:scale-110 transition"
              onClick={() => {
                setCurrentStory(story);
                setCurrentIndex(i);
              }}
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
                  alt="Story"
                  className="w-full h-full object-cover"
                />
              )}
              {isAdmin && (
                <button
                  className="absolute -top-2 -right-2 bg-white text-red-600 rounded-full w-6 h-6 flex items-center justify-center shadow hover:bg-red-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteStory(story.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>
            <span className="text-[10px] text-gray-500 mt-1">
              {formatTimeAgo(story.timestamp)}
            </span>
          </div>
        ))}
      </div>

      {currentStory && (
        <div
          className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-between"
          onClick={() => setCurrentStory(null)}
        >
          <button
            onClick={handlePrevStory}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white text-3xl z-10"
          >
            ‹
          </button>

          <div
            className="relative max-w-3xl w-full bg-white rounded-lg p-4 mx-auto z-20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-red-500 text-2xl"
              onClick={() => setCurrentStory(null)}
            >
              ×
            </button>
            <div className="w-full max-h-[75vh] overflow-hidden">
              {currentStory.mediaType === 'video' ? (
                <video
                  src={currentStory.mediaUrl}
                  className="w-full h-full object-contain"
                  controls
                  autoPlay
                />
              ) : (
                <img
                  src={currentStory.mediaUrl}
                  className="w-full h-full object-contain"
                  alt="Story"
                />
              )}
            </div>
            <div className="text-gray-600 text-sm mt-2">
              {formatTimeAgo(currentStory.timestamp)}
            </div>
          </div>

          <button
            onClick={handleNextStory}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white text-3xl z-10"
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
};

export default Stories;
