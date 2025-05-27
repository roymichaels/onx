import React, { useState, useEffect } from 'react';
import { gun } from '../../common/gun';

const AdminPostList = () => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const fetchPosts = () => {
      const fetchedPosts = [];
      gun
        .get('blog')
        .map()
        .once((post, key) => {
          if (post && post.blog_id) {
            fetchedPosts.push({ ...post, key });
          }
        });
      setTimeout(() => setPosts(fetchedPosts), 500);
    };

    fetchPosts();
  }, []);

  const handleDelete = (postId) => {
    gun.get('blog').get(postId).put(null);
    setPosts(posts.filter((post) => post.blog_id !== postId));
  };

  return (
    <div className="admin-post-list">
      <h2>Manage Posts</h2>
      {posts.length === 0 ? (
        <p>No posts available.</p>
      ) : (
        <ul>
          {posts.map((post) => (
            <li key={post.blog_id}>
              <h3>{post.title}</h3>
              <p>{post.des}</p>
              <button onClick={() => handleDelete(post.blog_id)}>Delete</button>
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
