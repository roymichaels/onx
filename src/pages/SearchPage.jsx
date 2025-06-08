import { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import { searchPosts } from '../common/search';
import FeedPost from '../components/FeedPost';
import LoadMore from '../components/LoadMore';
import { useAdmin } from '../contexts/AdminContext';
import FloatingCategorySelector from '../components/FloatingCategorySelector';
import { toast } from 'react-hot-toast';

const SearchPage = () => {
  const { isAdmin } = useAdmin();
  const [query, setQuery] = useState('');
  const [allPosts, setAllPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [selectedParent, setSelectedParent] = useState('');

  useEffect(() => {
    const collected = [];
    gun
      .get('feedposts')
      .map()
      .once((data, key) => {
        if (!data?.post_id) return;
        gun.get(`post/${data.post_id}`).once((post) => {
          if (post?.title) {
            if (!collected.find((p) => p.post_id === data.post_id)) {
              const categoryKey =
                typeof post.category === 'string'
                  ? post.category
                  : post.category?.key || '';

              collected.push({
                ...post,
                post_id: data.post_id,
                category: categoryKey,
              });

              setAllPosts([...collected]);
              setFilteredPosts([...collected]);
            }
          }
        });
      });
  }, []);

  useEffect(() => {
    if (query.trim()) {
      searchPosts(query).then((hits) => {
        const filtered = selectedParent
          ? hits.filter(
              (post) =>
                (post.category || '').toLowerCase() ===
                selectedParent.toLowerCase()
            )
          : hits;
        setFilteredPosts(filtered);
      });
    } else if (selectedParent) {
      setFilteredPosts(
        allPosts.filter(
          (post) =>
            (post.category || '').toLowerCase() === selectedParent.toLowerCase()
        )
      );
    } else {
      setFilteredPosts(allPosts);
    }
  }, [query, selectedParent, allPosts]);

  const handleDelete = async (post_id) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    try {
      gun.get('feedposts').get(post_id).put(null);
      gun.get(`post/${post_id}`).put(null);
      toast.success('Post deleted');
      setAllPosts((prev) => prev.filter((p) => p.post_id !== post_id));
      setFilteredPosts((prev) => prev.filter((p) => p.post_id !== post_id));
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };

  const handleEdit = (post) => {
    // You can implement edit functionality here if needed
    // For now, just console.log or navigate to edit page
    console.log('Edit post:', post);
  };

  return (
    <div className="p-4 md:ml-12">
      {/* Search Input */}
      <div className="mb-2 sticky top-0 bg-white z-10">
        <input
          type="text"
          placeholder="Search posts, captions, categories..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border p-3 rounded-lg"
        />
      </div>

      {/* Category Selector just below input */}
      <FloatingCategorySelector onSelect={setSelectedParent} />

      {/* Feed Layout - Same as FeedPage */}
      <div className="mt-4">
        {filteredPosts.length === 0 ? (
          <p className="text-gray-500 text-center">
            {query.trim() || selectedParent
              ? 'No posts found.'
              : 'No posts yet.'}
          </p>
        ) : (
          <LoadMore
            items={filteredPosts.sort(
              (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            )}
            itemsPerPage={10}
            wrapperClassName="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6"
            renderItem={(post) => (
              <FeedPost
                key={post.post_id}
                post={post}
                isAdmin={isAdmin}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
          />
        )}
      </div>
    </div>
  );
};

export default SearchPage;
