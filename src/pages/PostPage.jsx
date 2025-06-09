// src/pages/PostPage.jsx
import React, { useEffect, useState, useContext } from 'react';
import { useParams } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import { fetchPost } from '../common/post';
import FeedPost from '../components/FeedPost';
import PostEditModal from '../components/PostEditModal';
import { UserContext } from '../App';
import { useAdmin } from '../contexts/AdminContext';

export default function PostPage() {
  const { postId } = useParams();
  const { userAuth } = useContext(UserContext);
  const { isAdmin: globalAdmin } = useAdmin();
  const [post, setPost] = useState(null);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    fetchPost(postId, setPost);
  }, [postId]);

  if (!post) {
    return <p className="md:pl-16 p-4">Loading post…</p>;
  }

  const isAdmin =
    Boolean(globalAdmin) && userAuth.access_token === post.authorPub;

  const handleDelete = (id) => {
    if (!window.confirm('Delete this post?')) return;
    // remove from feed and post node
    fetch('feedposts')
      .then(() => {})
      .catch(() => {});
    // just reuse your gun logic:
    import('../common/gun').then(({ gun }) => {
      gun.get('feedposts').get(id).put(null);
      gun.get(`post/${id}`).put(null);
    });
  };

  return (
    <AnimationWrapper>
      <div className="md:pl-16 p-4">
        <FeedPost
          post={post}
          isAdmin={isAdmin}
          onEdit={() => setEditMode(true)}
          onDelete={handleDelete}
        />
      </div>

      {editMode && (
        <PostEditModal
          post={post}
          onClose={() => setEditMode(false)}
          onSave={() => setEditMode(false)}
        />
      )}
    </AnimationWrapper>
  );
}
