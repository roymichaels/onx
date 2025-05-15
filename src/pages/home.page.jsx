import { Link } from 'react-router-dom';
import AnimationWrapper from '../common/page-animation';
import InPageNavigation from '../components/inpage-navigation.component';
import { useState, useEffect } from 'react';
import { fetchBlogsByUser, user } from '../common/gun';
import { useContext } from 'react';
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
      if (
        !blog || // Filter null/undefined
        !blog.blog_id || // Filter blogs without id
        loadedBlogs[blog.blog_id] // Already loaded
      ) {
        return;
      }
      loadedBlogs[blog.blog_id] = true;
      setBlogs((prev) => [...prev, blog]);
    });
  }, [username]);

  return (
    <AnimationWrapper>
      <section className="h-container flex justify-center gap-10">
        {/* Latest Blogs */}
        <div className="w-full">
          <InPageNavigation
            routes={['home', 'trending']}
            defaultHidden={['trending']}
          >
            <AnimationWrapper>
              <div>
                {blogs.length === 0 ? (
                  <p>No blogs. yet</p>
                ) : (
                  uniqueBlogs
                    .sort(
                      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
                    )
                    .map((blog) => (
                      <div
                        key={blog.blog_id}
                        className="w-full mb-10 border-b border-grey pb-6"
                      >
                        {/* Top Row: Avatar, Username, Date */}

                        <Link to={`/blog/${blog.blog_id}`}>
                          <h2 className="text-xl font-semibold hover:underline">
                            {blog.title}
                          </h2>
                        </Link>
                        <p className="my-3  text-xl font-gelassio leading-7 max-sm:hidden-[1100px]:hidden line-clamp-2">
                          {blog.des}
                        </p>

                        <div className="flex flex-wrap gap-2 mt-2 text-sm text-gray-600 mb-4 ">
                          {Array.isArray(blog.tags) && blog.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {blog.tags.map((tag, i) => (
                                <span
                                  key={`${blog.blog_id}-${tag}-${i}`}
                                  className="btn-light"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          {/* Likes placeholder */}
                          <div className="flex items-center justify-between mb-2 text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                              <img
                                src={userAuth.profile_img}
                                alt="Profile"
                                className="w-6 h-6 rounded-full"
                              />
                              <p>@{userAuth.username}</p>
                            </div>

                            <p>
                              {new Date(blog.createdAt).toLocaleDateString()}
                            </p>
                            <span className=" ">
                              <i className="fi fi-rr-heart text-base"></i> 0
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </AnimationWrapper>{' '}
            <h1>Trending Blogs Here</h1>
          </InPageNavigation>
        </div>
        {/* Filter and trending blogs */}
        <div></div>
      </section>
    </AnimationWrapper>
  );
};

export default HomePage;
