// src/components/Banner.jsx
import { useEffect, useState } from 'react';
import { fetchBanners, addBanner } from '../common/banner';
import { toast } from 'react-hot-toast';
import { uploadImageToPinata } from '../common/pinata';

const Banner = ({ isAdmin }) => {
  const [banners, setBanners] = useState([]);

  useEffect(() => {
    fetchBanners(setBanners);
  }, []);

  const handleAdd = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const toastId = toast.loading('Uploading...');
      try {
        const url = await uploadImageToPinata(file);
        const banner = await addBanner(url);
        setBanners((prev) => [banner, ...prev]);
        toast.success('Banner added', { id: toastId });
      } catch (err) {
        toast.error('Upload failed', { id: toastId });
      }
    };
    input.click();
  };

  return (
    <div className="flex gap-4 overflow-x-auto py-2 px-4">
      {isAdmin && (
        <button
          onClick={handleAdd}
          className="w-24 h-24 rounded-xl border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-50"
        >
          +
        </button>
      )}
      {banners.map((b) => (
        <img
          key={b.id}
          src={b.url}
          alt="banner"
          className="w-24 h-24 rounded-xl object-cover"
        />
      ))}
    </div>
  );
};

export default Banner;
