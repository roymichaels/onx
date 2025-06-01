import { useContext, useState, useEffect } from 'react';
import { UserContext } from '../App';
import { user, gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';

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

const Stories = ({ isAdmin, dataPath = 'FeedStories' }) => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Modified story loading with debounce
  useEffect(() => {
    const seen = new Set();
    const loadedStories = [];
    let timeout;

    const storyRef = gun.get(dataPath); // <-- use dataPath prop here

    // Add throttling to Gun queries
    const handleStory = (story) => {
      if (
        !story ||
        typeof story !== 'object' ||
        story.deleted ||
        !story.id ||
        !story.mediaUrl ||
        seen.has(story.id)
      ) {
        return;
      }

      seen.add(story.id);
      loadedStories.push(story);

      // Debounce updates
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const sorted = loadedStories.sort(
          (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );
        setStories(sorted);
      }, 500);
    };

    storyRef.map().once(handleStory);

    return () => {
      clearTimeout(timeout);
      storyRef.off();
    };
  }, [dataPath]);

  // Modified upload handler with progress tracking
  const handleUploadStory = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length || isUploading) return;

    setIsUploading(true);
    setUploadProgress(0);

    const uploadQueue = files.slice(0, 5); // Limit to 5 files
    const total = uploadQueue.length;

    try {
      for (const [index, file] of uploadQueue.entries()) {
        try {
          // Update progress
          setUploadProgress(Math.round((index / total) * 100));

          // Add delay between uploads
          if (index > 0) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
          }

          // Validate file
          validateFileForPinata(file);

          // Upload to Pinata
          const mediaUrl = await uploadImageToPinata(file);

          if (!mediaUrl) {
            throw new Error('Upload failed');
          }

          const storyId = `${Date.now()}-${Math.random()}`;
          const mediaType = file.type.startsWith('video') ? 'video' : 'image';

          // Store in Gun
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
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error);
          toast.error(`Failed to upload ${file.name}: ${error.message}`);
        }

        // Update final progress
        setUploadProgress(Math.round(((index + 1) / total) * 100));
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

      if (e.key === 'ArrowLeft') {
        handlePrevStory(e);
      } else if (e.key === 'ArrowRight') {
        handleNextStory(e);
      } else if (e.key === 'Escape') {
        closeStory();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentStory, currentIndex]);

  const openStory = (story) => {
    const index = stories.findIndex((s) => s.id === story.id);
    setCurrentIndex(index);
    setCurrentStory(story);
  };
  const closeStory = () => setCurrentStory(null);

  return (
    <div className="flex flex-col gap-2 left-0">
      <div className="flex gap-4 overflow-x-auto p-2">
        {isAdmin && (
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center 
                         ${
                           isUploading
                             ? 'opacity-50 cursor-not-allowed'
                             : 'hover:scale-110'
                         } 
                         bg-blue border-2 border-blue-500 transition-all`}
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

        {stories.map((story) => (
          <div key={story.id} className="flex flex-col items-center">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-200 border-2 border-gray-300 relative hover:scale-110 hover:shadow-lg transition-transform"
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
                  className="absolute -top-3 -right-3 text-red-500 bg-white rounded-full w-6 h-6 flex items-center justify-center font-bold text-xl shadow hover:bg-red-100 transition"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteStory(story.id);
                  }}
                  title="Delete story"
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
          className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-80 flex items-center justify-between z-50"
          onClick={closeStory}
        >
          {/* Left Arrow */}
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

          {/* Story Content */}
          <div
            className="relative mx-auto bg-white p-4 rounded-lg w-full max-w-3xl h-full max-h-[90vh] flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-2 right-2 text-gray-600 text-2xl hover:text-red-500 z-10"
              onClick={closeStory}
            >
              &times;
            </button>

            {/* Story Counter */}
            <div className="absolute top-4 left-4 text-gray-600 text-sm">
              {currentIndex + 1} / {stories.length}
            </div>

            {/* Media Container */}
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

            {/* Story Info */}
            <div className="absolute bottom-4 left-4 text-gray-600 text-sm">
              {formatTimeAgo(currentStory.timestamp)}
            </div>
          </div>

          {/* Right Arrow */}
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
