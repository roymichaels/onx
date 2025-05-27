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
