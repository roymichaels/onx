import React, { useEffect, useState, useContext } from 'react';
import { gun } from '../common/gun';
import { fetchPost } from '../common/post';
import FeedPost from '../components/FeedPost';
import LoadMore from '../components/LoadMore';
import { useAdmin } from '../contexts/AdminContext';
import FloatingCategorySelector from '../components/FloatingCategorySelector';
import { toast } from 'react-hot-toast';
import { UserContext } from '../App';

export default function SearchPage() {
  const { isAdmin } = useAdmin();
  const { userAuth } = useContext(UserContext);
  const [query, setQuery] = useState('');
  const [allPosts, setAllPosts] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [selectedParent, setSelectedParent] = useState('');

  // Load every feed entry once and normalize via fetchPost
  useEffect(() => {
    const loaded = [];
    const feed = gun.get('feedposts');

    feed.map().once((entry) => {
      if (!entry?.post_id) return;
      fetchPost(entry.post_id, (full) => {
        if (!full || full.deleted) return;
        if (!loaded.find((p) => p.post_id === full.post_id)) {
          loaded.push(full);
          setAllPosts([...loaded]);
          setFiltered([...loaded]);
        }
      });
    });

    return () => feed.off();
  }, []);

  // Apply text + category filters
  useEffect(() => {
    let arr = [...allPosts];

    if (query.trim()) {
      const q = query.toLowerCase();
      arr = arr.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.caption.toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
      );
    }

    if (selectedParent) {
      arr = arr.filter(
        (p) => (p.category || '').toLowerCase() === selectedParent.toLowerCase()
      );
    }

    setFiltered(arr);
  }, [query, selectedParent, allPosts]);

  const handleDelete = (id) => {
    if (!confirm('Delete this post?')) return;
    gun.get('feedposts').get(id).put(null);
    gun.get(`post/${id}`).put(null);
    toast.success('Deleted!');
    setAllPosts((p) => p.filter((x) => x.post_id !== id));
    setFiltered((p) => p.filter((x) => x.post_id !== id));
  };

  const handleEdit = (post) => {
    console.log('Edit post:', post);
    // implement your edit flow here if needed
  };

  return (
    <div className="md:pl-16 p-4">
      {/* Search input */}
      <div className="mb-2 sticky top-0 bg-white z-10">
        <input
          type="text"
          placeholder="Search posts…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border p-3 rounded-lg"
        />
      </div>

      {/* Category filter */}
      <FloatingCategorySelector onSelect={setSelectedParent} />

      {/* Results grid */}
      <div className="mt-4">
        {filtered.length === 0 ? (
          <p className="text-gray-500 text-center">
            {query || selectedParent ? 'No posts found.' : 'No posts yet.'}
          </p>
        ) : (
          <LoadMore
            items={filtered.sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            )}
            itemsPerPage={10}
            wrapperClassName="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6"
            renderItem={(pst) => (
              <FeedPost
                key={pst.post_id}
                post={pst}
                // only the author can edit/delete their own post
                isAdmin={userAuth.access_token === pst.authorPub}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          />
        )}
      </div>
    </div>
  );
}
