import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import InPageNavigation from '../components/inpage-navigation.component';
import { useState, useEffect, useContext } from 'react';
import { fetchBlogsByUser } from '../common/gun';
import { UserContext } from '../App';

const HomePage = () => {
  const [blogs, setBlogs] = useState([]);
  const { userAuth } = useContext(UserContext);

  const uniqueBlogs = [];
  const seen = {};
  for (let blog of blogs) {
    if (blog && blog.blog_id && !seen[blog.blog_id]) {
      uniqueBlogs.push(blog);
      seen[blog.blog_id] = true;
    }
  }

  const username = 'roymichaels14';

  useEffect(() => {
    const loadedBlogs = {};
    setBlogs([]); // Reset on mount

    fetchBlogsByUser(username, (blog) => {
      if (!blog || !blog.blog_id || loadedBlogs[blog.blog_id]) {
        return;
      }
      loadedBlogs[blog.blog_id] = true;
      setBlogs((prev) => [...prev, blog]);
    });
  }, [username]);

  return (
    <AnimationWrapper>
      <section className="h-container flex justify-center gap-10">
        <div className="w-full">
          <InPageNavigation
            routes={['home', 'trending']}
            defaultHidden={['trending']}
          >
            <AnimationWrapper>
              <div>
                {uniqueBlogs.length === 0 ? (
                  <p>No blogs yet.</p>
                ) : (
                  uniqueBlogs
                    .sort(
                      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
                    )
                    .map((blog) => (
                      <Link
                        key={blog.blog_id}
                        to={`/blog/${blog.blog_id}`}
                        className="block w-full mb-8 border-b border-grey pb-6 transition hover:bg-gray-50 rounded-xl group"
                        style={{ textDecoration: 'none' }}
                      >
                        <div className="flex justify-between items-start gap-6">
                          {/* Left: Blog Content */}
                          <div className="flex-1 min-w-0">
                            {/* Top: Avatar, Username, Date */}
                            <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                              <img
                                src={userAuth.profile_img}
                                alt="Profile"
                                className="w-6 h-6 rounded-full"
                              />
                              <span className="font-semibold">
                                @{userAuth.username}
                              </span>
                              <span className="mx-2">•</span>
                              <span>
                                {new Date(blog.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            {/* Blog Title */}
                            <h2 className="text-xl font-semibold group-hover:underline mb-1">
                              {blog.title}
                            </h2>
                            {/* Blog Description */}
                            <p className="text-gray-700 text-base mb-2 line-clamp-2">
                              {blog.des}
                            </p>
                            {/* Tags */}
                            <div className="flex flex-wrap gap-2 mb-3">
                              {Array.isArray(blog.tags) &&
                                blog.tags.length > 0 &&
                                blog.tags.map((tag, i) => (
                                  <span
                                    key={`${blog.blog_id}-${tag}-${i}`}
                                    className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-xs font-medium btn-light"
                                  >
                                    {tag}
                                  </span>
                                ))}
                            </div>
                            {/* Likes */}
                            <div className="flex items-center gap-2 text-gray-500 text-sm">
                              <i className="fi fi-rr-heart"></i> 0
                            </div>
                          </div>

                          {/* Right: Blog Banner */}
                          <div className="w-[100px] h-[100px] flex-shrink-0 rounded-lg bg-gray-200 overflow-hidden border border-gray-200">
                            {blog.banner ? (
                              <img
                                src={blog.banner}
                                alt={blog.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <span>Blog Banner</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))
                )}
              </div>
            </AnimationWrapper>
            <h1>Trending Blogs Here</h1>
          </InPageNavigation>
        </div>
      </section>
    </AnimationWrapper>
  );
};

export default HomePage;
