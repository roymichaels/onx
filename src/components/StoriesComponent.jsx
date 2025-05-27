import { useContext, useState, useEffect } from 'react';
import { UserContext } from '../App';
import { user } from '../common/gun';
import { toast } from 'react-hot-toast';
import axios from 'axios';

const Stories = () => {
  const { userAuth } = useContext(UserContext);
  const [stories, setStories] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentStory, setCurrentStory] = useState(null);

  const ADMIN_USERNAMES = (import.meta.env.VITE_ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((username) => username.trim());

  useEffect(() => {
    // Check if the logged-in user is an admin
    user.get('alias').once((alias) => {
      if (ADMIN_USERNAMES.includes(alias)) {
        setIsAdmin(true);
      }
    });

    // Fetch stories from Gun.js
    user
      .get('stories')
      .map()
      .once((story) => {
        if (story) {
          setStories((prev) => [...prev, story]);
        }
      });
  }, [ADMIN_USERNAMES]);

  const handleUploadStory = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      // Upload to Pinata
      const formData = new FormData();
      formData.append('file', file);

      const res = await axios.post(
        'https://api.pinata.cloud/pinning/pinFileToIPFS',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: import.meta.env.VITE_PINATA_JWT,
          },
        }
      );

      const mediaUrl = `https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`;
      const story = {
        id: Date.now(),
        uploader: userAuth.username,
        mediaUrl,
        timestamp: new Date().toISOString(),
      };

      // Save story to Gun.js
      user.get('stories').set(story);
      toast.success('Story uploaded successfully!');
    } catch (error) {
      console.error('Error uploading story:', error);
      toast.error('Failed to upload story. Please try again.');
    }
  };

  const openStory = (story) => {
    setCurrentStory(story);
  };

  const closeStory = () => {
    setCurrentStory(null);
  };

  return (
    <div className="stories-container">
      <div className="stories-list">
        {isAdmin && (
          <div className="story-circle add-story">
            <label htmlFor="upload-story">
              <i className="fi fi-rr-add"></i>
            </label>
            <input
              id="upload-story"
              type="file"
              accept="image/*,video/*"
              onChange={handleUploadStory}
              style={{ display: 'none' }}
            />
          </div>
        )}

        {stories.map((story) => (
          <div
            key={story.id}
            className="story-circle"
            onClick={() => openStory(story)}
          >
            <img src={story.mediaUrl} alt="Story Thumbnail" />
          </div>
        ))}
      </div>

      {currentStory && (
        <div className="story-viewer" onClick={closeStory}>
          <div className="story-content">
            <img src={currentStory.mediaUrl} alt="Story" />
          </div>
        </div>
      )}
    </div>
  );
};

export default Stories;

import './StoriesComponent.css';
