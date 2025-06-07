import { useEffect, useState } from 'react';
import { searchPosts, fetchParentCategories } from '../common/search';
import FeedPostPreview from '../components/FeedPostPreview';
import { useAdmin } from '../contexts/AdminContext';

const getTileClass = (index) => {
  const mod = index % 10;
  return mod === 2 || mod === 7
    ? 'row-span-2 col-span-2'
    : 'row-span-1 col-span-1';
};

const SearchPage = () => {
  const { isAdmin } = useAdmin();
  const [query, setQuery] = useState('');
  const [allPosts, setAllPosts] = useState([]);
  const [filteredPosts, setFilteredPosts] = useState([]);
  const [parentCats, setParentCats] = useState([]);
  const [selectedParent, setSelectedParent] = useState('');

  useEffect(() => {
    fetchParentCategories().then(setParentCats);
  }, []);

  useEffect(() => {
    const collected = [];
    gun
      .get('feedposts')
      .map()
      .once((data, key) => {
        if (!data?.post_id) return;
        gun.get(`post/${data.post_id}`).once((post) => {
          if (post && post.title) {
            const already = collected.find((p) => p.post_id === data.post_id);
            if (!already) {
              collected.push({ ...post, post_id: data.post_id });
              setAllPosts([...collected]);
              setFilteredPosts([...collected]);
            }
          }
        });
      });
  }, []);

  useEffect(() => {
    if (query.trim() || selectedParent) {
      searchPosts(query).then((hits) => {
        const filtered = selectedParent
          ? hits.filter((post) =>
              post.category
                ?.toLowerCase()
                .includes(selectedParent.toLowerCase())
            )
          : hits;
        setFilteredPosts(filtered);
      });
    } else {
      setFilteredPosts(allPosts);
    }
  }, [query, selectedParent, allPosts]);

  return (
    <div className="p-4 md:ml-12">
      {/* Search Input */}
      <div className="mb-4 sticky top-0 bg-white z-10">
        <input
          type="text"
          placeholder="Search posts, captions, categories..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border p-3 rounded-lg"
        />
      </div>

      {/* Filter Buttons */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-2">
        {parentCats.map((cat) => (
          <button
            key={cat.key}
            onClick={() =>
              setSelectedParent(cat.key === selectedParent ? '' : cat.key)
            }
            className={`px-4 py-2 rounded-full border text-sm whitespace-nowrap transition ${
              selectedParent === cat.key
                ? 'bg-black text-white'
                : 'bg-white text-black'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Masonry Post Grid */}
      <div className="grid grid-cols-3 auto-rows-[120px] gap-1">
        {filteredPosts.map((post, i) => {
          const isLarge = i % 7 === 0; // every 7th post is bigger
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
