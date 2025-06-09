import React, { useState, useEffect, useContext } from 'react';
import { gun } from '../common/gun';
import { UserContext } from '../App';
import AnimationWrapper from '../common/page-animation';
import Stories from '../components/StoriesComponent';
import FeedPost from '../components/FeedPost';
import PostEditModal from '../components/PostEditModal';
import { useAdmin } from '../contexts/AdminContext';
import BackToTop from '../components/BackToTop';
import { fetchPost } from '../common/post';

export default function FeedPage() {
  const { userAuth } = useContext(UserContext);
  const { isAdmin } = useAdmin();
  const [posts, setPosts] = useState([]);
  const [edit, setEdit] = useState(null);
  const [create, setCreate] = useState(false);

  useEffect(() => {
    if (!userAuth?.access_token) return;
    const loaded = [];
    const feed = gun.get('feedposts');

    feed.map().once((entry) => {
      if (!entry?.post_id) return;
      fetchPost(entry.post_id, (full) => {
        if (!full || full.deleted) return;
        if (!loaded.find((x) => x.post_id === full.post_id)) {
          loaded.push(full);
          setPosts([...loaded]);
        }
      });
    });

    return () => feed.off();
  }, [userAuth]);

  const deletePost = (id) => {
    if (!confirm('Delete this post?')) return;
    gun.get('feedposts').get(id).put(null);
    gun.get(`post/${id}`).put(null);
    setPosts((p) => p.filter((x) => x.post_id !== id));
  };

  return (
    <AnimationWrapper>
      <div className="md:pl-16 p-4">
        {/* top stories */}
        <div className="flex overflow-x-auto gap-6 py-4 px-2">
          <Stories isAdmin={isAdmin} />
        </div>

        {/* posts grid */}
        {posts.length === 0 ? (
          <p className="text-gray-500 text-center">No posts yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts
              .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              .map((pst) => (
                <FeedPost
                  key={pst.post_id}
                  post={pst}
                  isAdmin={isAdmin} // <-- use admin‐role
                  onEdit={setEdit}
                  onDelete={deletePost}
                />
              ))}
          </div>
        )}

        {/* + Create */}
        {isAdmin && (
          <button
            onClick={() => setCreate(true)}
            className="mt-6 px-4 py-2 bg-black text-white rounded"
          >
            + Create
          </button>
        )}

        {/* modal */}
        {(create || edit) && (
          <PostEditModal
            post={
              edit || {
                post_id: Date.now().toString(),
                title: '',
                caption: '',
                category: '',
                strainType: '',
                banner: [],
              }
            }
            onClose={() => {
              setCreate(false);
              setEdit(null);
            }}
            onSave={() => {
              setCreate(false);
              setEdit(null);
            }}
          />
        )}

        <BackToTop />
      </div>
    </AnimationWrapper>
  );
}
