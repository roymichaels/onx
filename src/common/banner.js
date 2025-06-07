import { gun } from './gun';

export const createBanner = async (file, username, mediaUrl) => {
  const id = `${Date.now()}-${Math.random()}`;
  await gun.get('FeedBanners').get(id).put({
    id,
    mediaUrl,
    uploader: username,
    timestamp: new Date().toISOString(),
  });
};
