import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCategoryByKey, useLikes, addShare } from '../common/feedpost';
import { toast } from 'react-hot-toast';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import { Menu } from '@headlessui/react';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const FeedPost = ({ post, onEdit, onDelete, isAdmin = false }) => {
  if (!post || !post.post_id) return null;

  const [category, setCategory] = useState({});
  const { liked, likesCount, toggleLike } = useLikes(post.post_id);
  const swiperRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (post?.category) {
      getCategoryByKey(post.category).then(setCategory);
    }
  }, [post?.category]);

  const goToPost = () => navigate(`/post/${post.post_id}`);

  const handleShare = async () => {
    try {
      await addShare(post.post_id);
      await navigator.clipboard.writeText(
        `${window.location.origin}/post/${post.post_id}`
      );
      toast.success('קישור הועתק!');
    } catch (err) {
      toast.error('שגיאה בהעתקת הקישור');
    }
  };

  const mediaArray = Array.isArray(post.banner)
    ? post.banner
    : [post.banner].filter(Boolean);

  const isInViewport = (el) => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.bottom <=
        (window.innerHeight || document.documentElement.clientHeight)
    );
  };

  useEffect(() => {
    const checkVisibility = () => {
      if (swiperRef.current?.el && swiperRef.current.autoplay) {
        const visible = isInViewport(swiperRef.current.el);
        visible
          ? swiperRef.current.autoplay.start()
          : swiperRef.current.autoplay.stop();
      }
    };

    checkVisibility();
    window.addEventListener('scroll', checkVisibility);
    window.addEventListener('resize', checkVisibility);
    return () => {
      window.removeEventListener('scroll', checkVisibility);
      window.removeEventListener('resize', checkVisibility);
    };
  }, []);

  return (
    <div className="bg-white rounded-lg shadow mb-6 relative">
      {/* Admin Dropdown */}
      {isAdmin && (onEdit || onDelete) && (
        <div className="absolute top-3 right-3 z-10">
          <Menu as="div" className="relative inline-block text-left">
            <Menu.Button className="text-gray-500 hover:text-black">
              <i className="fi fi-rr-menu-dots text-xl"></i>
            </Menu.Button>
            <Menu.Items className="absolute right-0 mt-2 w-28 origin-top-right bg-white border border-gray-200 divide-y divide-gray-100 rounded-md shadow-lg">
              <div className="px-1 py-1">
                {onEdit && (
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => onEdit(post)}
                        className={`${
                          active ? 'bg-gray-100' : ''
                        } w-full text-left px-3 py-2 text-sm text-gray-700`}
                      >
                        ✏️ Edit
                      </button>
                    )}
                  </Menu.Item>
                )}
                {onDelete && (
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => onDelete(post.post_id)}
                        className={`${
                          active ? 'bg-red-100 text-red-600' : 'text-red-500'
                        } w-full text-left px-3 py-2 text-sm`}
                      >
                        ❌ Delete
                      </button>
                    )}
                  </Menu.Item>
                )}
              </div>
            </Menu.Items>
          </Menu>
        </div>
      )}

      {/* Header */}
      <div
        onClick={goToPost}
        className="flex items-center gap-3 p-3 border-b cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200">
          <img
            src={
              category?.imageUrl ||
              'https://red-definite-wolf-677.mypinata.cloud/ipfs/QmS6Vt54RqeW5jqjhhXbravSKvtFJY2R1HZupu1LirebuK'
            }
            alt={category?.name}
            className="w-full h-full object-cover aspect-square"
          />
        </div>
        <div className="font-semibold text-sm">
          {category?.name || 'קטגוריה'}
        </div>
      </div>

      {/* Carousel */}
      {mediaArray.length > 0 && (
        <div className="relative aspect-square">
          <Swiper
            ref={swiperRef}
            modules={[Navigation, Pagination, Autoplay]}
            navigation
            pagination={{ clickable: true }}
            autoplay={{ delay: 5000, disableOnInteraction: false }}
            loop
          >
            {mediaArray.map((media, idx) => {
              const src = media?.url || media;
              const isVideo = src?.endsWith('.mp4');
              return (
                <SwiperSlide key={idx}>
                  <div
                    onClick={goToPost}
                    className="w-full h-full cursor-pointer"
                  >
                    {isVideo ? (
                      <video
                        src={src}
                        controls
                        className="w-full h-full object-cover"
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={src}
                        className="w-full h-full object-cover"
                        alt=""
                      />
                    )}
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between items-center p-3">
        <div className="flex gap-4 text-xl">
          {/* <button onClick={toggleLike}>
            <i
              className={`fi ${
                liked ? 'fi-sr-heart text-red-500' : 'fi-rr-heart'
              }`}
            ></i>
          </button> */}
          <button onClick={handleShare}>
            <i className="fi fi-rr-paper-plane-top"></i>
          </button>
        </div>
        {/* <div className="text-xs text-gray-500">{likesCount} לייקים</div> */}
      </div>

      {/* Caption */}
      <div onClick={goToPost} className="px-4 pb-4 text-sm cursor-pointer">
        <div className="font-semibold">{post.title}</div>
        {post.caption && (
          <div className="text-gray-600 mt-1">{post.caption}</div>
        )}
      </div>
    </div>
  );
};

export default FeedPost;
