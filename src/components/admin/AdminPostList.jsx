import React, { useState, useEffect } from 'react';
import { gun } from '../../common/gun';

const AdminPostList = () => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const fetchPosts = () => {
      const fetchedPosts = [];
      gun
        .get('post/${postID}')
        .map()
        .on((post, key) => {
          if (post && post.post_id) {
            fetchedPosts.push({ ...post, key });
          }
        });
      setTimeout(() => setPosts(fetchedPosts), 500);
    };

    fetchPosts();
  }, []);

  const handleDelete = (postId) => {
    gun.get('post').get(postId).put(null);
    setPosts(posts.filter((post) => post.post_id !== postId));
  };

  return (
    <div className="admin-post-list">
      <h2>Manage Posts</h2>
      {posts.length === 0 ? (
        <p>No posts available.</p>
      ) : (
        <ul>
          {posts.map((post) => (
            <li key={post.post_id}>
              <h3>{post.title}</h3>
              <p>{post.des}</p>
              <button onClick={() => handleDelete(post.post_id)}>Delete</button>
              <button onClick={() => alert('Edit functionality coming soon!')}>
                Edit
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminPostList;
