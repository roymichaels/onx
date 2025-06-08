import { useEffect, useState } from 'react';
import { gun } from '../common/gun';
import { searchPosts } from '../common/search';
import FeedPostPreview from '../components/FeedPostPreview';
import { useAdmin } from '../contexts/AdminContext';
import FloatingCategorySelector from '../components/FloatingCategorySelector';

const getTileClass = (index) =>
  index % 10 === 2 || index % 10 === 7
    ? 'row-span-2 col-span-2'
    : 'row-span-1 col-span-1';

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

      {/* Masonry-style feed */}
      <div className="grid grid-cols-3 auto-rows-[120px] gap-1 mt-2">
        {filteredPosts.map((post, i) => {
          const isLarge = i % 7 === 0;
          return (
            <div
              key={post.post_id}
              className={`overflow-hidden ${
                isLarge ? 'row-span-2 col-span-2' : 'row-span-1 col-span-1'
              }`}
            >
              <FeedPostPreview
                post={post}
                className="w-full h-full !rounded-none"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SearchPage;
