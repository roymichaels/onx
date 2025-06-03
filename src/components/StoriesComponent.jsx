// ✅ FULLY FIXED Stories Component with Loader + Stable Upload Handling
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
  if (day < 30) return `${Math.floor(day / 7)} week(s) ago`;
  return `${Math.floor(day / 30)} month(s) ago`;
};

const Stories = ({ isAdmin, dataPath = 'FeedStories' }) => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user.is) return;
    const seen = new Set();
    let temp = [];
    let renderTimeout;
    let forceRenderTimeout;
    const ref = gun.get(dataPath);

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

      clearTimeout(renderTimeout);
      renderTimeout = setTimeout(() => {
        setStories(
          temp.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        );
        setLoading(false);
      }, 1000);
    };

    forceRenderTimeout = setTimeout(() => {
      setStories(
        temp.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      );
      setLoading(false);
    }, 3000);

    ref.map().on(handleStory);
    return () => {
      ref.off();
      clearTimeout(renderTimeout);
      clearTimeout(forceRenderTimeout);
    };
  }, [dataPath, user.is]);

  const handleUploadStory = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || isUploading) return;

    setIsUploading(true);
    setUploadProgress(0);

    const uploadQueue = files.slice(0, 5);
    try {
      for (let index = 0; index < uploadQueue.length; index++) {
        const file = uploadQueue[index];
        try {
          setUploadProgress(Math.round((index / uploadQueue.length) * 100));
          validateFileForPinata(file);
          const mediaUrl = await uploadImageToPinata(file);
          if (!mediaUrl) throw new Error('No media URL returned');

          const storyId = `${Date.now()}-${Math.random()}`;
          const mediaType = file.type.startsWith('video') ? 'video' : 'image';

          await new Promise((resolve, reject) => {
            gun
              .get(dataPath)
              .get(storyId)
              .put(
                {
                  id: storyId,
                  uploader: userAuth?.username || 'anonymous',
                  mediaUrl,
                  mediaType,
                  timestamp: new Date().toISOString(),
                  type: 'feed_story',
                },
                (ack) => {
                  if (ack.err) reject(new Error(ack.err));
                  else resolve();
                }
              );
          });

          toast.success(`Uploaded ${file.name}`);
        } catch (err) {
          toast.error(`Failed to upload ${file.name}: ${err.message}`);
          console.error(err);
        }
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const handlePrevStory = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : stories.length - 1));
    setCurrentStory(
      stories[currentIndex > 0 ? currentIndex - 1 : stories.length - 1]
    );
  };

  const handleNextStory = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev < stories.length - 1 ? prev + 1 : 0));
    setCurrentStory(
      stories[currentIndex < stories.length - 1 ? currentIndex + 1 : 0]
    );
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

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!currentStory) return;
      if (e.key === 'ArrowLeft') handlePrevStory(e);
      else if (e.key === 'ArrowRight') handleNextStory(e);
      else if (e.key === 'Escape') setCurrentStory(null);
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentStory, currentIndex]);

  return (
    <div className="flex flex-col gap-2 left-0">
      <div className="flex gap-4 overflow-x-auto p-2">
        {isAdmin && (
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center ${
              isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-110'
            } bg-blue border-2 border-blue-500 transition-all`}
          >
            <label
              htmlFor="upload-story"
              className={isUploading ? 'cursor-not-allowed' : 'cursor-pointer'}
            >
              <i
                className={`fi fi-rr-${
                  isUploading ? 'spinner spin' : 'add'
                } text-xl text-blue-500`}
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

        {loading && (
          <div className="text-sm text-gray-400 animate-pulse">
            Loading stories...
          </div>
        )}

        {!loading &&
          stories.map((story) => (
            <div key={story.id} className="flex flex-col items-center">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-200 border-2 border-gray-300 relative hover:scale-110 hover:shadow-lg transition-transform"
                onClick={() => {
                  setCurrentIndex(stories.findIndex((s) => s.id === story.id));
                  setCurrentStory(story);
                }}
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
                    className="absolute -top-3 -right-3 text-red-500 bg-white rounded-full w-6 h-6 flex items-center justify-center font-bold text-xl shadow hover:bg-red-100 transition"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteStory(story.id);
                    }}
                  >
                    ×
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
          className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-80 flex items-center justify-between z-50"
          onClick={() => setCurrentStory(null)}
        >
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-black hover:text-gray-300 z-10 p-4"
            onClick={handlePrevStory}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          <div
            className="relative mx-auto bg-white p-4 rounded-lg w-full max-w-3xl h-full max-h-[90vh] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-600 text-2xl hover:text-red-500 z-10"
              onClick={() => setCurrentStory(null)}
            >
              &times;
            </button>
            <div className="absolute top-4 left-4 text-gray-600 text-sm">
              {currentIndex + 1} / {stories.length}
            </div>
            <div className="w-full h-full flex items-center justify-center overflow-hidden">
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
                  alt="Story"
                  className="w-full h-full object-contain"
                />
              )}
            </div>
            <div className="absolute bottom-4 left-4 text-gray-600 text-sm">
              {formatTimeAgo(currentStory.timestamp)}
            </div>
          </div>

          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-black hover:text-gray-300 z-10 p-4"
            onClick={handleNextStory}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default Stories;
