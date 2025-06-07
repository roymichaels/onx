// src/pages/search.page.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { searchPosts, fetchParentCategories } from '../common/search';
import CategorySelector from '../components/CategorySelector';
import { useAdmin } from '../contexts/AdminContext';
import Catalog from '../components/Catalog';
import FeedPostPreview from '../components/FeedPostPreview';

const SearchPage = () => {
  const { isAdmin } = useAdmin();
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState([
    {
      key: 'all',
      name: 'All',
      imageUrl: '../imgs/logo.png',
    },
  ]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [parentCats, setParentCats] = useState([]);
  const [selectedParent, setSelectedParent] = useState('');

  useEffect(() => {
    fetchParentCategories().then(setParentCats);
  }, []);

  const handleSearch = async () => {
    const hits = await searchPosts(query);
    const filtered = selectedParent
      ? hits.filter((post) => post.category?.includes(selectedParent))
      : hits;
    setResults(filtered);
  };

  useEffect(() => {
    if (query.trim()) handleSearch();
    else setResults([]);
  }, [query, selectedParent]);

  return (
    <div className="p-4 md:ml-12">
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search posts, captions, categories..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full border p-3 rounded-lg"
        />
        <div className="w-full bg-white z-10 px-1 py-1 sticky top-[70px]">
          <Catalog isAdmin={isAdmin} />
        </div>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto">
        {parentCats.map((cat) => (
          <button
            key={cat.key}
            onClick={() =>
              setSelectedParent(cat.key === selectedParent ? '' : cat.key)
            }
            className={`px-4 py-2 rounded-full border whitespace-nowrap ${
              selectedParent === cat.key
                ? 'bg-black text-white'
                : 'bg-white text-black'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {results.map((post) => (
          <FeedPostPreview
            key={post.post_id}
            post={post}
            className="min-w-[160px] max-w-max"
          />
        ))}
        {results.length === 0 && query && (
          <p className="text-center text-sm text-gray-500 mt-4">
            No results found.
          </p>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
