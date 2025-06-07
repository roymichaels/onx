// src/components/Catalog.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { gun } from '../common/gun';
import { fetchAllCategories } from '../common/catalog';
import UnfoldingCategoryList from './UnfoldingCategoryList';
import CategorySelector from './CategorySelector';

const hardcodedParents = [
  { key: 'flowers', name: 'Flowers | פרחים' },
  { key: 'extracts', name: 'Extracts | תמציות' },
  { key: 'specials', name: 'Specials | מיוחדים' },
];

const Catalog = () => {
  const [allCategories, setAllCategories] = useState([]);
  const [selectedParent, setSelectedParent] = useState('');

  useEffect(() => {
    fetchAllCategories().then(setAllCategories);
  }, []);

  const childCategories = allCategories.filter(
    (cat) => cat.parentKey === selectedParent
  );

  return (
    <div className="space-y-4">
      <UnfoldingCategoryList
        categories={hardcodedParents}
        selectedKey={selectedParent}
        onSelect={setSelectedParent}
      />

      {childCategories.map((cat) => (
        <CategoryRow key={cat.key} category={cat} />
      ))}
    </div>
  );
};

const CategoryRow = ({ category }) => {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const collected = [];
    gun
      .get('feedposts')
      .map()
      .once((data) => {
        if (!data?.post_id) return;
        gun.get(`post/${data.post_id}`).once((post) => {
          if (
            post &&
            !post.deleted &&
            post.category === category.key &&
            !collected.find((p) => p.post_id === post.post_id)
          ) {
            collected.push(post);
            setPosts([...collected]);
          }
        });
      });
  }, [category.key]);

  if (posts.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="px-2 mb-2">
        <h3 className="text-lg font-semibold">{category.name}</h3>
      </div>
      <div className="flex gap-4 overflow-x-auto px-2">
        {posts.map((post) => (
          <FeedPostPreview
            key={post.post_id}
            post={post}
            className="min-w-[160px]"
          />
        ))}
      </div>
      <CategorySelector />
    </div>
  );
};

export default Catalog;
