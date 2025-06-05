import { useState, useEffect, useContext } from 'react';
import { get, set } from 'idb-keyval';
import { UserContext } from '../App';
import { gun, fetchStoriesForPost } from '../common/gun';
import { uploadImageToPinata, validateFileForPinata } from '../common/pinata';
import { toast } from 'react-hot-toast';

const formatTimeAgo = (timestamp) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  const min = Math.floor(diff / 60000);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (day > 0) return `${day}d ago`;
  if (hr > 0) return `${hr}h ago`;
  if (min > 0) return `${min}m ago`;
  return 'Just now';
};

const Stories = ({ isAdmin = false, dataPath = 'FeedStories' }) => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [current, setCurrent] = useState(null);
  const [index, setIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const cacheKey = `stories:${dataPath}`;

  useEffect(() => {
    get(cacheKey).then((cached) => {
      if (Array.isArray(cached)) {
        setStories(cached);
        setLoaded(true);
      }
    });
  }, [dataPath]);

  useEffect(() => {
    const ref = gun.get(dataPath);
    const buffer = [];
    const seen = new Set();

    const handler = (story) => {
      if (
        !story ||
        !story.id ||
        seen.has(story.id) ||
        story.deleted ||
        !story.mediaUrl
      )
        return;
      seen.add(story.id);
      buffer.push(story);

      const sorted = [...buffer].sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      );
      setStories(sorted);
      set(cacheKey, sorted);
      setLoaded(true);
    };

    ref.map().on(handler);
    return () => ref.off();
  }, [dataPath]);

  const uploadStories = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);

    for (const file of files) {
      try {
        await validateFileForPinata(file);
        const url = await uploadImageToPinata(file);
        const id = `${Date.now()}-${Math.random()}`;
        const type = file.type.includes('video') ? 'video' : 'image';

        await gun
          .get(dataPath)
          .get(id)
          .put({
            id,
            uploader: userAuth?.username || 'anon',
            mediaUrl: url,
            mediaType: type,
            timestamp: new Date().toISOString(),
          });

        toast.success(`Uploaded ${file.name}`);
      } catch (err) {
        toast.error(err.message || 'Upload failed');
      }
    }

    setUploading(false);
    e.target.value = '';
  };

  const deleteStory = (id) => {
    gun.get(dataPath).get(id).put({ deleted: true });
    const newList = stories.filter((s) => s.id !== id);
    setStories(newList);
    set(cacheKey, newList);
    toast.success('Deleted');
  };

  const prev = () => {
    const i = index === 0 ? stories.length - 1 : index - 1;
    setIndex(i);
    setCurrent(stories[i]);
  };

  const next = () => {
    const i = index === stories.length - 1 ? 0 : index + 1;
    setIndex(i);
    setCurrent(stories[i]);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-4 overflow-x-auto p-2">
        {isAdmin && (
          <label className="w-20 h-20 rounded-full bg-gray-100 border-2 flex items-center justify-center cursor-pointer hover:scale-105 transition">
            <input
              type="file"
              accept="image/*,video/*,.mov,video/quicktime"
              multiple
              disabled={uploading}
              onChange={uploadStories}
              className="hidden"
            />
            <i className="fi fi-rr-plus text-xl text-gray-600" />
          </label>
        )}

        {!loaded ? (
          <div className="text-gray-400 animate-pulse text-sm">Loading...</div>
        ) : (
          stories.map((s, i) => (
            <div
              key={s.id}
              onClick={() => {
                setCurrent(s);
                setIndex(i);
              }}
              className="w-20 h-20 rounded-full overflow-hidden border-2 relative hover:scale-105 transition cursor-pointer"
            >
              {s.mediaType === 'video' ? (
                <video
                  src={s.mediaUrl}
                  className="w-full h-full object-cover"
                  muted
                />
              ) : (
                <img
                  src={s.mediaUrl}
                  className="w-full h-full object-cover"
                  alt="story"
                />
              )}
              {isAdmin && (
                <button
                  className="absolute -top-2 -right-2 bg-white text-red-500 rounded-full w-5 h-5 text-xs flex items-center justify-center shadow"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteStory(s.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {current && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center"
          onClick={() => setCurrent(null)}
        >
          <div
            className="relative bg-white rounded-xl w-[90vw] max-w-3xl h-[85vh] p-4 flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setCurrent(null)}
              className="absolute top-2 right-2 text-gray-500 text-xl hover:text-red-500"
            >
              ×
            </button>

            <div className="absolute top-4 left-4 text-sm text-gray-600">
              {formatTimeAgo(current.timestamp)}
            </div>

            <div className="w-full h-full flex items-center justify-center">
              {current.mediaType === 'video' ? (
                <video
                  src={current.mediaUrl}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              ) : (
                <img
                  src={current.mediaUrl}
                  alt="story"
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            <div
              className="absolute left-2 top-1/2 -translate-y-1/2 text-white text-xl cursor-pointer"
              onClick={prev}
            >
              ◀
            </div>
            <div
              className="absolute right-2 top-1/2 -translate-y-1/2 text-white text-xl cursor-pointer"
              onClick={next}
            >
              ▶
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stories;
