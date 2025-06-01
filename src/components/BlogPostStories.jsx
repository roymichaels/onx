import { useState, useEffect, useContext } from 'react';
import { gun, user } from '../common/gun';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';
import { nanoid } from 'nanoid';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';
import VideoThumbnail from './VideoThumbnail';
// Add this function at the top of the file, after the imports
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

const BlogPostStories = ({ blogId }) => {
  const [stories, setStories] = useState([]);
  const [currentStory, setCurrentStory] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { userAuth } = useContext(UserContext);
  const { isAdmin } = useAdmin();
  const alias = user.is?.alias;
  const ENV_ADMIN_USERNAMES = (
    import.meta.env.VITE_ADMIN_USERNAMES || 'thecongress'
  )
    .split(',')
    .map((u) => u.trim());
  const isAdminHere = isAdmin || (alias && ENV_ADMIN_USERNAMES.includes(alias));

  useEffect(() => {
    const ref = gun.get(`blog/${blogId}/stories`);
    const loaded = [];
    let timeout;

    const handleStory = (story) => {
      if (!story || story.deleted) return;
      if (!loaded.some((s) => s.id === story.id)) {
        loaded.push(story);

        // Debounce updates
        clearTimeout(timeout);
        timeout = setTimeout(() => {
          const sorted = loaded.sort(
            (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
          );
          setStories(sorted);
        }, 300);
      }
    };

    ref.map().once(handleStory);

    return () => {
      clearTimeout(timeout);
      ref.off();
    };
  }, [blogId]);

  const handleUploadStories = async (e) => {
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

          const storyId = nanoid();
          const mediaType = file.type.startsWith('video') ? 'video' : 'image';
          const timestamp = new Date().toISOString();
          const uploader = user.is?.alias || 'anonymous';

          const newStory = {
            id: storyId,
            mediaUrl,
            mediaType,
            timestamp,
            uploader,
            blogId,
          };

          // Store in Gun
          await new Promise((resolve, reject) => {
            gun
              .get(`blog/${blogId}/stories`)
              .get(storyId)
              .put(newStory, (ack) => {
                if (ack.err) reject(new Error(ack.err));
                else resolve();
              });
          });

          setStories((prev) => [newStory, ...prev]);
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

  const handleDeleteStory = async (storyId) => {
    if (!confirm('Are you sure you want to delete this story?')) return;

    try {
      await gun
        .get(`blog/${blogId}/stories`)
        .get(storyId)
        .put({ deleted: true });

      setStories((prev) => prev.filter((s) => s.id !== storyId));
      toast.success('Story deleted');

      // If the deleted story is currently viewed, close the viewer
      if (currentStory?.id === storyId) {
        setCurrentStory(null);
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete story');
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

  return (
    <div className="w-full py-4">
      <div className="flex gap-3 overflow-x-auto p-2">
        {isAdminHere && (
          <label
            className={`
            w-20 h-20 
            flex items-center justify-center 
            bg-blue-100 rounded-full 
            ${
              isUploading
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-pointer hover:bg-blue-200'
            }
            relative
          `}
          >
            {isUploading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-medium text-blue-500">
                  {uploadProgress}%
                </span>
              </div>
            ) : (
              <i className="fi fi-rr-add text-blue-500 text-xl" />
            )}
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleUploadStories}
              disabled={isUploading}
              className="hidden"
            />
          </label>
        )}
        {stories.map((story) => (
          <div key={story.id} className="flex flex-col items-center">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-200 border-2 border-gray-300 relative hover:scale-110 hover:shadow-lg transition-transform overflow-hidden"
              onClick={() => {
                const index = stories.findIndex((s) => s.id === story.id);
                setCurrentIndex(index);
                setCurrentStory(story);
              }}
            >
              // Replace the story preview section:
              {story.mediaType === 'video' ? (
                <div className="relative w-full h-full">
                  <video
                    src={story.mediaUrl}
                    className="w-full h-full object-cover rounded-full"
                    muted
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <i className="fi fi-rr-play-circle text-white text-xl opacity-75" />
                  </div>
                </div>
              ) : (
                <img
                  src={story.mediaUrl}
                  alt="Story"
                  className="w-full h-full object-cover rounded-full"
                />
              )}
              // Replace the story viewer modal:
              {currentStory && (
                <div className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-80 flex items-center justify-between z-50">
                  <div className="relative mx-auto bg-white p-4 rounded-lg w-full max-w-3xl h-full max-h-[90vh] flex flex-col items-center justify-center">
                    {currentStory.mediaType === 'video' ? (
                      <video
                        src={currentStory.mediaUrl}
                        className="w-full h-full object-contain"
                        controls
                        autoPlay
                        playsInline
                      />
                    ) : (
                      <img
                        src={currentStory.mediaUrl}
                        alt="Story"
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>
                  {/* Keep existing navigation buttons */}
                </div>
              )}{' '}
            </div>
            <p className="text-[10px] text-gray-600 mt-1">
              {formatTimeAgo(story.timestamp)}
            </p>
          </div>
        ))}{' '}
      </div>

      {/* Story Viewer Modal */}
      {currentStory && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
          onClick={() => setCurrentStory(null)}
        >
          <div
            className="relative w-full h-full md:w-auto md:h-auto md:max-w-3xl md:max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {currentStory.mediaType === 'video' ? (
              <video
                src={currentStory.mediaUrl}
                className="w-full h-full object-contain"
                controls
                playsInline
                controlsList="nodownload"
                preload="metadata"
                webkit-playsinline="true"
                x-webkit-airplay="allow"
                autoPlay
              />
            ) : (
              <img
                src={currentStory.mediaUrl}
                alt="story"
                className="w-full h-full object-contain"
              />
            )}
          </div>

          {/* Left Arrow */}
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 z-10 p-4"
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

          {/* Right Arrow */}
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 z-10 p-4"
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

export default BlogPostStories;
