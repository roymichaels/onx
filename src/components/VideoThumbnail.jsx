import { useState, useEffect, useRef } from 'react';

const VideoThumbnail = ({ src, className }) => {
  const [thumbnail, setThumbnail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current) return;

    const video = videoRef.current;

    const generateThumbnail = () => {
      try {
        // Wait for metadata to load
        if (video.duration === Infinity || isNaN(video.duration)) {
          return;
        }

        // Set to 1 second or video duration if less than 1 second
        const seekTime = Math.min(1, video.duration);
        video.currentTime = seekTime;
      } catch (err) {
        console.error('Error seeking video:', err);
      }
    };

    const handleTimeUpdate = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setThumbnail(dataUrl);
        setIsLoading(false);
      } catch (err) {
        console.error('Error generating thumbnail:', err);
      }
    };

    const handleMetadataLoaded = () => {
      generateThumbnail();
    };

    video.addEventListener('loadedmetadata', handleMetadataLoaded);
    video.addEventListener('seeked', handleTimeUpdate);

    return () => {
      video.removeEventListener('loadedmetadata', handleMetadataLoaded);
      video.removeEventListener('seeked', handleTimeUpdate);
    };
  }, [src]);

  return (
    <div className={`${className} relative overflow-hidden`}>
      {thumbnail ? (
        <img
          src={thumbnail}
          alt="Video thumbnail"
          className="w-full h-full object-cover rounded-full"
        />
      ) : (
        <div className="w-full h-full bg-gray-200 animate-pulse flex items-center justify-center rounded-full">
          <i className="fi fi-rr-play-circle text-gray-400 text-xl" />
        </div>
      )}
      <video
        ref={videoRef}
        src={src}
        className="hidden"
        muted
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <i className="fi fi-rr-play-circle text-white text-xl opacity-75" />
      </div>
    </div>
  );
};

export default VideoThumbnail;
