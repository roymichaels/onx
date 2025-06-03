import axios from 'axios';

export const uploadImageToPinata = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await axios.post(
      'https://api.pinata.cloud/pinning/pinFileToIPFS',
      formData,
      {
        maxBodyLength: Infinity,
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: import.meta.env.VITE_PINATA_JWT || '', // Optional for now
        },
      }
    );

    return `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
  } catch (err) {
    console.error('Pinata upload failed:', err.response?.data || err.message);
    return null;
  }
};

export const validateFileForPinata = (file) => {
  // Check if file exists
  if (!file) throw new Error('No file provided');

  // Check file size (max 10MB)
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB in bytes
  if (file.size > MAX_SIZE) {
    throw new Error('File size too large (max 10MB)');
  }

  // Check file type
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/quicktime', // <-- add this
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Allowed: JPG, PNG, GIF, WEBP, MP4');
  }

  // For videos, check duration if possible
  if (file.type === 'video/mp4') {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = function () {
        window.URL.revokeObjectURL(video.src);
        if (this.duration > 60) {
          // 60 seconds max
          reject(new Error('Video must be shorter than 60 seconds'));
        }
        resolve(true);
      };

      video.onerror = function () {
        reject(new Error('Failed to load video metadata'));
      };

      video.src = URL.createObjectURL(file);
    });
  }

  return Promise.resolve(true);
};
