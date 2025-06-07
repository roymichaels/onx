import { useContext, useEffect, useState } from 'react';
import { UserContext } from '../App';
import { gun } from '../common/gun';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';

const BannerComponent = ({ isAdmin }) => {
  const { userAuth } = useContext(UserContext);
  const [banners, setBanners] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const ref = gun.get('FeedBanners');
    const seen = new Set();
    const items = [];

    ref.map().once((data) => {
      if (!data || !data.mediaUrl || data.deleted || seen.has(data.id)) return;
      seen.add(data.id);
      items.push(data);
      items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setBanners([...items.slice(0, 10)]);
    });

    return () => ref.off();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((i) => (i + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners]);

  const uploadBanner = async (e) => {
    const file = e.target.files[0];
    if (!file || !userAuth) return;

    try {
      await validateFileForPinata(file);
      const mediaUrl = await uploadImageToPinata(file);
      const id = `${Date.now()}-${Math.random()}`;

      await gun.get('FeedBanners').get(id).put({
        id,
        mediaUrl,
        uploader: userAuth.username,
        timestamp: new Date().toISOString(),
      });

      toast.success('Banner uploaded');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteBanner = (id) => {
    gun
      .get('FeedBanners')
      .get(id)
      .put({ deleted: true }, () => {
        toast.success('Banner deleted');
        setBanners((prev) => prev.filter((b) => b.id !== id));
      });
  };

  return (
    <div className="relative w-full h-60 rounded-xl overflow-hidden shadow">
      {banners[activeIndex] && (
        <img
          src={banners[activeIndex].mediaUrl}
          alt="Banner"
          className="w-full h-full object-cover transition-all duration-700"
        />
      )}

      {isAdmin && (
        <>
          <label className="absolute top-2 left-2 bg-white rounded-full p-2 cursor-pointer shadow">
            <input type="file" onChange={uploadBanner} className="hidden" />
            <i className="fi fi-rr-plus text-blue-500 text-xl"></i>
          </label>
          <button
            onClick={() => deleteBanner(banners[activeIndex]?.id)}
            className="absolute top-2 right-2 bg-white text-red-500 rounded-full p-2 shadow"
          >
            ×
          </button>
        </>
      )}
    </div>
  );
};

export default BannerComponent;
