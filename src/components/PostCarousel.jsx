// src/components/PostCarousel.jsx
import { useKeenSlider } from 'keen-slider/react';
import 'keen-slider/keen-slider.min.css';

const PostCarousel = ({ media = [] }) => {
  const [sliderRef] = useKeenSlider({
    loop: false,
    slides: {
      origin: 'center',
      perView: 1,
      spacing: 8,
    },
  });

  if (!media.length) return null;

  return (
    <div
      ref={sliderRef}
      className="keen-slider aspect-square rounded-lg overflow-hidden"
    >
      {media.map((item, idx) => {
        const url = item?.url || item;
        const type = item?.type || (url?.endsWith('.mp4') ? 'video' : 'image');

        return (
          <div key={idx} className="keen-slider__slide">
            {type === 'video' ? (
              <video
                src={url}
                controls
                preload="metadata"
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={url}
                alt={`Slide ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default PostCarousel;
