import { useState, useEffect, useRef } from 'react';

const VideoThumbnail = ({ src, className }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = 1; // Skip to 1 second for thumbnail

      const handleLoaded = () => {
        setIsLoaded(true);
      };

      videoRef.current.addEventListener('loadeddata', handleLoaded);
      return () => {
        if (videoRef.current) {
          videoRef.current.removeEventListener('loadeddata', handleLoaded);
        }
      };
    }
  }, [src]);

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        className={`${className} ${!isLoaded ? 'hidden' : ''}`}
        muted
        playsInline
        preload="metadata"
      />
      {!isLoaded && (
        <div
          className={`${className} bg-gray-200 animate-pulse flex items-center justify-center`}
        >
          <i className="fi fi-rr-play-circle text-gray-400 text-xl" />
        </div>
      )}
    </>
  );
};

export default VideoThumbnail;
