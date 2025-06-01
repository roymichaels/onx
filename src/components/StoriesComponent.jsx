import { useState, useEffect, useRef, useContext } from 'react';
import { gun, user } from '../common/gun';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';
import { nanoid } from 'nanoid';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';

// Utility function for time formatting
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

// Improved VideoThumbnail component
const VideoThumbnail = ({ src, className, onError }) => {
  const [thumbnail, setThumbnail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!src) {
      setError(true);
      setIsLoading(false);
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    let hasGenerated = false;

    const generateThumbnail = () => {
      if (hasGenerated) return;

      try {
        // Ensure video has valid dimensions and duration
        if (
          !video.videoWidth ||
          !video.videoHeight ||
          video.duration === Infinity ||
          isNaN(video.duration) ||
          video.duration === 0
        ) {
          return;
        }

        // Set to 1 second or 10% of video duration, whichever is smaller
        const seekTime = Math.min(1, video.duration * 0.1);
        video.currentTime = seekTime;
      } catch (err) {
        console.error('Error seeking video:', err);
        setError(true);
        setIsLoading(false);
        onError?.(err);
      }
    };

    const handleTimeUpdate = () => {
      if (hasGenerated) return;

      try {
        // Create canvas for thumbnail generation
        const canvas = canvasRef.current || document.createElement('canvas');
        const targetWidth = 320;
        const targetHeight = 320;

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');

        // Calculate aspect ratio to maintain video proportions
        const aspectRatio = video.videoWidth / video.videoHeight;
        let drawWidth = targetWidth;
        let drawHeight = targetHeight;
        let offsetX = 0;
        let offsetY = 0;

        if (aspectRatio > 1) {
          // Video is wider than tall
          drawHeight = targetWidth / aspectRatio;
          offsetY = (targetHeight - drawHeight) / 2;
        } else {
          // Video is taller than wide
          drawWidth = targetHeight * aspectRatio;
          offsetX = (targetWidth - drawWidth) / 2;
        }

        // Fill background with black
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        // Draw video frame
        ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setThumbnail(dataUrl);
        setIsLoading(false);
        hasGenerated = true;
      } catch (err) {
        console.error('Error generating thumbnail:', err);
        setError(true);
        setIsLoading(false);
        onError?.(err);
      }
    };

    const handleLoadedMetadata = () => {
      generateThumbnail();
    };

    const handleError = (err) => {
      console.error('Video loading error:', err);
      setError(true);
      setIsLoading(false);
      onError?.(err);
    };

    const handleCanPlay = () => {
      generateThumbnail();
    };

    // Add event listeners
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('seeked', handleTimeUpdate);
    video.addEventListener('error', handleError);
    video.addEventListener('canplay', handleCanPlay);

    // Start loading
    video.load();

    // Cleanup
    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('seeked', handleTimeUpdate);
      video.removeEventListener('error', handleError);
      video.removeEventListener('canplay', handleCanPlay);
    };
  }, [src, onError]);

  if (error) {
    return (
      <div
        className={`${className} bg-gray-200 flex items-center justify-center`}
      >
        <i className="fi fi-rr-play text-gray-400 text-2xl" />
      </div>
    );
  }

  if (isLoading || !thumbnail) {
    return (
      <>
        <video
          ref={videoRef}
          src={src}
          style={{ display: 'none' }}
          muted
          playsInline
          preload="metadata"
        />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        <div
          className={`${className} bg-gray-100 flex items-center justify-center animate-pulse`}
        >
          <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
        </div>
      </>
    );
  }

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        style={{ display: 'none' }}
        muted
        playsInline
        preload="metadata"
      />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <div className={`${className} relative`}>
        <img
          src={thumbnail}
          alt="Video thumbnail"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 bg-black/50 rounded-full flex items-center justify-center">
            <i className="fi fi-rr-play text-white text-sm" />
          </div>
        </div>
      </div>
    </>
  );
};

// Enhanced Media Player Modal
const MediaPlayerModal = ({ story, onClose, onNext, onPrev, totalStories }) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [onClose, onNext, onPrev]);

  const handleVideoError = () => {
    setError(true);
    toast.error('Error loading video');
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(handleVideoError);
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/95 z-[999] flex items-center justify-center"
      onClick={onClose}
    >
      {/* Close Button */}
      <button
        className="absolute top-4 right-4 text-white hover:text-gray-300 z-[1001] p-2 bg-black/50 rounded-full"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <i className="fi fi-rr-cross text-xl" />
      </button>

      {/* Story Info */}
      <div className="absolute top-4 left-4 text-white z-[1001]">
        <p className="text-sm opacity-75">
          {story.uploader} • {formatTimeAgo(story.timestamp)}
        </p>
      </div>

      {/* Content Container */}
      <div
        className="relative w-full h-full flex items-center justify-center p-4 max-w-4xl mx-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {story.mediaType === 'video' ? (
          <div className="relative w-full h-full flex items-center justify-center">
            {error ? (
              <div className="text-white text-center">
                <i className="fi fi-rr-exclamation text-4xl mb-4" />
                <p>Unable to load video</p>
              </div>
            ) : (
              <video
                ref={videoRef}
                src={story.mediaUrl}
                className="w-full h-auto max-h-[85vh] object-contain"
                controls
                playsInline
                webkit-playsinline="true"
                x-webkit-airplay="allow"
                controlsList="nodownload"
                onError={handleVideoError}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onClick={togglePlay}
              />
            )}
          </div>
        ) : (
          <img
            src={story.mediaUrl}
            alt="Story"
            className="w-full h-auto max-h-[85vh] object-contain"
            onError={() => toast.error('Error loading image')}
          />
        )}
      </div>

      {/* Navigation Arrows */}
      {totalStories > 1 && (
        <>
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 z-[1001] p-3 bg-black/50 rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              onPrev();
            }}
          >
            <i className="fi fi-rr-angle-left text-xl" />
          </button>

          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 z-[1001] p-3 bg-black/50 rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              onNext();
            }}
          >
            <i className="fi fi-rr-angle-right text-xl" />
          </button>
        </>
      )}
    </div>
  );
};

// Main Stories Component
const Stories = ({
  dataPath, // e.g., 'stories' for homepage or 'blog/{blogId}/stories' for blog posts
  showUpload = true,
  maxUploadFiles = 5,
  className = '',
  thumbnailSize = 'w-20 h-20',
}) => {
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

  const isAdminUser = isAdmin || (alias && ENV_ADMIN_USERNAMES.includes(alias));

  // Load stories from Gun
  useEffect(() => {
    if (!dataPath) return;

    const ref = gun.get(dataPath);
    const loaded = [];
    let debounceTimeout;

    const handleStory = (story, key) => {
      // Only accept stories with a valid mediaUrl and mediaType
      if (!story || story.deleted || !story.mediaUrl || !story.mediaType)
        return;

      // Prevent duplicates
      const existingIndex = loaded.findIndex(
        (s) => s.id === story.id || s.id === key
      );
      if (existingIndex >= 0) {
        loaded[existingIndex] = { ...story, id: story.id || key };
      } else {
        loaded.push({ ...story, id: story.id || key });
      }

      // Debounce updates to prevent excessive re-renders
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => {
        const sorted = loaded
          .filter((s) => s.mediaUrl && !s.deleted)
          .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setStories(sorted);
      }, 100);
    };

    ref.map().once(handleStory);

    return () => {
      clearTimeout(debounceTimeout);
      ref.off();
    };
  }, [dataPath]);

  // Upload handler
  const handleUploadStories = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length || isUploading) return;

    setIsUploading(true);
    setUploadProgress(0);

    const uploadQueue = files.slice(0, maxUploadFiles);
    const total = uploadQueue.length;

    try {
      for (const [index, file] of uploadQueue.entries()) {
        try {
          setUploadProgress(Math.round((index / total) * 100));

          // Add delay between uploads to prevent rate limiting
          if (index > 0) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
          }

          validateFileForPinata(file);
          const mediaUrl = await uploadImageToPinata(file);

          if (!mediaUrl) throw new Error('Upload failed');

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
          };

          // Store in Gun
          await new Promise((resolve, reject) => {
            gun
              .get(dataPath)
              .get(storyId)
              .put(newStory, (ack) => {
                if (ack.err) reject(new Error(ack.err));
                else resolve();
              });
          });

          toast.success(`Uploaded ${file.name}`);
        } catch (error) {
          console.error(`Error uploading ${file.name}:`, error);
          toast.error(`Failed to upload ${file.name}: ${error.message}`);
        }

        setUploadProgress(Math.round(((index + 1) / total) * 100));
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  // Delete handler
  const handleDeleteStory = async (storyId) => {
    if (!confirm('Are you sure you want to delete this story?')) return;

    try {
      await gun.get(dataPath).get(storyId).put({ deleted: true });
      setStories((prev) => prev.filter((s) => s.id !== storyId));
      toast.success('Story deleted');

      if (currentStory?.id === storyId) {
        setCurrentStory(null);
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete story');
    }
  };

  // Navigation handlers
  const handlePrevStory = () => {
    const newIndex = currentIndex > 0 ? currentIndex - 1 : stories.length - 1;
    setCurrentIndex(newIndex);
    setCurrentStory(stories[newIndex]);
  };

  const handleNextStory = () => {
    const newIndex = currentIndex < stories.length - 1 ? currentIndex + 1 : 0;
    setCurrentIndex(newIndex);
    setCurrentStory(storys[newIndex]);
  };

  const openStory = (story) => {
    const index = stories.findIndex((s) => s.id === story.id);
    setCurrentIndex(index);
    setCurrentStory(story);
  };

  return (
    <div className={`w-full py-4 ${className}`}>
      <div className="flex gap-3 overflow-x-auto p-2 scrollbar-hide">
        {/* Upload button */}
        {showUpload && isAdminUser && (
          <label
            className={`
              ${thumbnailSize} flex-shrink-0
              flex items-center justify-center 
              bg-blue-100 rounded-full 
              ${
                isUploading
                  ? 'opacity-50 cursor-not-allowed'
                  : 'cursor-pointer hover:bg-blue-200 transition-colors'
              }
              relative border-2 border-dashed border-blue-300
            `}
          >
            {isUploading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-medium text-blue-600">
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

        {/* Stories list */}
        {stories.map((story) => (
          <div
            key={story.id}
            className="flex flex-col items-center flex-shrink-0"
          >
            <div
              className={`
                ${thumbnailSize} rounded-full 
                flex items-center justify-center 
                bg-gray-200 border-2 border-gray-300 
                relative hover:scale-105 hover:shadow-lg 
                transition-all duration-200 overflow-hidden 
                cursor-pointer group
              `}
              onClick={() => openStory(story)}
            >
              {story.mediaType === 'video' ? (
                <div className="w-full h-full flex items-center justify-center bg-black rounded-full">
                  <i className="fi fi-rr-play text-white text-2xl" />
                </div>
              ) : (
                <img
                  src={story.mediaUrl}
                  alt="Story"
                  className="w-full h-full object-cover rounded-full"
                  onError={(e) => {
                    e.target.src =
                      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="%23ccc"/><text x="50%" y="50%" text-anchor="middle" dy=".3em">?</text></svg>';
                  }}
                />
              )}
              {isAdminUser && (
                <button
                  className="absolute -top-3 -right-3 w-6 h-6 bg-red-500 text-black rounded-full text-xs flex items-center justify-center shadow-md hover:scale-110 transition-transform"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteStory(story.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>

            <p className="text-[10px] text-gray-600 mt-1 max-w-[80px] truncate">
              {formatTimeAgo(story.timestamp)}
            </p>
          </div>
        ))}
      </div>

      {/* Media Player Modal */}
      {currentStory && (
        <div
          className="fixed inset-0 bg-black/95 z-[999] flex items-center justify-center"
          onClick={() => setCurrentStory(null)}
          style={{ touchAction: 'none' }} // Prevents iOS scroll issues
        >
          {/* Close Button */}
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-[1001] p-2 bg-black/50 rounded-full"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentStory(null);
            }}
          >
            <i className="fi fi-rr-cross text-xl" />
          </button>

          {/* Story Info */}
          <div className="absolute top-4 left-4 text-white z-[1001]">
            <p className="text-sm opacity-75">
              {currentStory.uploader} • {formatTimeAgo(currentStory.timestamp)}
            </p>
          </div>

          {/* Content Container */}
          <div
            className="relative w-full h-full flex items-center justify-center p-4 max-w-4xl mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {currentStory.mediaType === 'video' ? (
              <video
                src={currentStory.mediaUrl}
                className="w-full h-auto max-h-[85vh] object-contain"
                controls
                playsInline
                webkit-playsinline="true"
                x-webkit-airplay="allow"
                muted // Needed for autoplay on iOS
                autoPlay
                preload="auto"
                style={{ background: '#000' }}
              />
            ) : (
              <img
                src={currentStory.mediaUrl}
                alt="Story"
                className="w-full h-auto max-h-[85vh] object-contain"
              />
            )}
          </div>

          {/* Navigation Arrows */}
          {stories.length > 1 && (
            <>
              <button
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 z-[1001] p-3 bg-black/50 rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevStory();
                }}
              >
                <i className="fi fi-rr-angle-left text-xl" />
              </button>
              <button
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-gray-300 z-[1001] p-3 bg-black/50 rounded-full"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextStory();
                }}
              >
                <i className="fi fi-rr-angle-right text-xl" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Stories;
