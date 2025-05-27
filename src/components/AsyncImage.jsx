import { gun } from '../common/gun'; // adjust if needed
import { useEffect, useState } from 'react';

const AsyncImage = ({ fileRef, caption }) => {
  const [url, setUrl] = useState('');

  useEffect(() => {
    gun.get(fileRef).once((val) => {
      if (val && typeof val === 'string') {
        setUrl(val);
      }
    });
  }, [fileRef]);

  if (!url) return null;

  return (
    <div className="my-4">
      <img src={url} alt={caption || 'Image'} className="w-full rounded-md" />
      {caption && (
        <p className="text-sm text-center text-gray-500 mt-1">{caption}</p>
      )}
    </div>
  );
};

export default AsyncImage;
