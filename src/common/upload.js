import axios from 'axios';

// Resolve upload endpoint. If not provided via env, default to the local server
// running on port 8765. This avoids hitting the public domain which may not
// forward POST requests correctly.
const ENDPOINT =
  import.meta.env.VITE_UPLOAD_ENDPOINT || 'http://localhost:8765/upload';

export const uploadMedia = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await axios.post(ENDPOINT, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.url;
  } catch (err) {
    console.error('Upload failed:', err.response?.data || err.message);
    return null;
  }
};

export const validateFileForUpload = (file) => {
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
