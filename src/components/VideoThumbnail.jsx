import { useState, useEffect, useRef } from 'react';

const VideoThumbnail = ({ src, className }) => {
  const [thumbnail, setThumbnail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      const video = videoRef.current;

      const generateThumbnail = async () => {
        try {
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
          canvas.getContext('2d').drawImage(video, 0, 0);
          setThumbnail(canvas.toDataURL('image/jpeg'));
          setIsLoading(false);
        } catch (err) {
          console.error('Error generating thumbnail:', err);
        }
      };

      video.addEventListener('loadeddata', generateThumbnail);
      video.addEventListener('seeked', handleTimeUpdate);

      return () => {
        video.removeEventListener('loadeddata', generateThumbnail);
        video.removeEventListener('seeked', handleTimeUpdate);
      };
    }
  }, [src]);

  return (
    <div className={`${className} relative overflow-hidden`}>
      {thumbnail ? (
        <img
          src={thumbnail}
          alt="Video thumbnail"
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gray-200 animate-pulse flex items-center justify-center">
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
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <i className="fi fi-rr-play-circle text-white text-xl opacity-75" />
      </div>
    </div>
  );
};

export default VideoThumbnail;
