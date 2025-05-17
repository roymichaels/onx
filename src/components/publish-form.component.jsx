import { Toaster, toast } from 'react-hot-toast';
import AnimationWrapper from '../common/page-animation';
import { useContext } from 'react';
import { EditorContext } from '../pages/editor.pages';
import Tag from './tags.component';
import { gun, user } from '../common/gun';
import { nanoid } from 'nanoid'; // for unique blog ID
import { useNavigate } from 'react-router-dom';
const categories = [
  'Business',
  'Self Development',
  'Resistance',
  'Self Sovereignty',
  'Finance',
];

const PublishForm = () => {
  const navigate = useNavigate();

  let characterLimit = 200;
  let tagLimit = 10;
  let {
    blog,
    blog: { banner, title, tags, des },
    setEditorState,
    setBlog,
  } = useContext(EditorContext);

  const handleCloseEvent = () => {
    setEditorState('editor');
  };

  const handleBlockTitleChange = (e) => {
    let input = e.target;

    setBlog({ ...blog, title: input.value });
  };
  const handleBlockDesChange = (e) => {
    let input = e.target;

    setBlog({ ...blog, des: input.value });
  };

  const handleTitleKeyDown = (e) => {
    if (e.keyCode == 13) {
      e.preventDefault();
    }
  };

  const handleKeyDown = (e) => {
    if (e.keyCode == 13 || e.keyCode == 188) {
      e.preventDefault();

      let tag = e.target.value;

      if (tags.length < tagLimit) {
        if (!tags.includes(tag) && tag.length) {
          setBlog({ ...blog, tags: [...tags, tag] });
        }
      } else {
        toast.error(`You can add maximum ${tagLimit}`);
      }

      e.target.value = '';
    }
  };

  const handlePublish = async () => {
    if (!title.trim()) return toast.error('You must provide a title');
    if (!des.trim() || des.length > 200)
      return toast.error('Description too long');
    if (!banner) return toast.error('Please upload a banner');
    if (!tags.length || tags.length > 10) return toast.error('Add 1–10 tags');

    try {
      let loadingToast = toast.loading('Uploading...');
      const blogID = nanoid();
      const blocks = blog.content?.blocks || [];
      const pub = user.is.pub;

      // 🔥 Fetch readable username from user profile
      let authorUsername = '';
      await new Promise((resolve) => {
        user
          .get('profile')
          .get('username')
          .once((name) => {
            authorUsername = name || user.is.alias || user.is.pub;
            resolve();
          });
      });

      // Fetch profile image
      let authorProfileImg = '';
      await new Promise((resolve) => {
        user.get('profile_img').once((img) => {
          authorProfileImg = img || '/default-avatar.png';
          resolve();
        });
      });

      const blogMeta = {
        blog_id: blogID,
        type: blog.type || 'article',
        title,
        banner,
        des,
        createdAt: new Date().toISOString(),
        authorUsername, // <--- Always the readable one!
        authorPub: pub,
        category: blog.category || '', // <--- ADD THIS!

        authorProfileImg,
        activity: {
          total_likes: 0,
          total_comments: 0,
          total_reads: 0,
        },
      };
      const blogRef = gun.get(`blog/${blogID}`);
      blogRef.put(blogMeta);

      tags.forEach((tag) => blogRef.get('tags').set(tag));
      blocks.forEach((block, i) => {
        if (block && block.type && block.data) {
          blogRef.get('blocks').get(`${blogID}-${i}`).put({
            type: block.type,
            data: block.data,
            order: i,
          });
        }
      });

      // Link to user
      gun.get(`user/@${authorUsername}`).put(gun.get(`user/${pub}`));
      const userRef = gun.get(`user/${pub}`);
      userRef.get('posts').set(blogRef);
      blogRef.get('author').put(userRef);

      toast.success('Blog published successfully!');
      toast.dismiss(loadingToast);

      setEditorState('editor');
      setTimeout(() => navigate('/'), 500);
    } catch (err) {
      console.error('Publish error:', err);
      toast.error('Failed to publish. Try again.');
    }
  };

  return (
    <AnimationWrapper>
      <button
        className="w-12 h-12 absolute right-[5vw] z-10 top=[5%] lg:top-[10%]"
        onClick={handleCloseEvent}
      >
        <i className="fi fi-br-cross"></i>
      </button>

      <section className="w-screen min-h-screen grid items-center lg:grid-cols-2 py-16 lg:gap-4">
        <Toaster />

        <div className="max-w-[550px] center">
          <p className="text-dark-grey mb-1">Preview</p>
          <div className="w-full aspect-video rounded-lg  bg-grey mt-4">
            <img src={banner} />
          </div>

          <h1 className="text-4xl font-medium mt-2 leading-tight line-clamp-2">
            {title}
          </h1>
          <p className="text-dark-grey mb-2 mt-9">Category</p>
          <div className="flex flex-wrap gap-3 mb-4">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`px-4 py-2 rounded-full transition border 
        ${blog.category === category ? 'btn-dark' : 'btn-light'}`}
                onClick={() => setBlog({ ...blog, category })}
              >
                {category}
              </button>
            ))}
          </div>

          <p className="font-gelasio line-clamp-2 text-2xl leading-7 mt-4">
            {des}
          </p>
        </div>

        <div className="border-grey lg:boreder-1 lg:pl-8 ">
          <p className="text-dark-grey mb-2 mt-9">Post Type</p>
          <div className="flex gap-3 my-4">
            {['article', 'promotion', 'product'].map((type) => (
              <button
                key={type}
                type="button"
                className={`px-4 py-2 rounded-full transition 
        ${blog.type === type ? 'btn-dark' : 'btn-light'}`}
                onClick={() => setBlog({ ...blog, type })}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>

          <p className="text-dark-grey mb-2 mt-9"> Title</p>
          <input
            type="text"
            onChange={handleBlockTitleChange}
            placeholder="Blog Title"
            defaultValue={title}
            className="input-box pl-4 "
          />
          <p className="text-dark-grey mb-2 mt-9">Short Description</p>
          <textarea
            onKeyDown={handleTitleKeyDown}
            maxLength={characterLimit}
            defaultValue={des}
            onChange={handleBlockDesChange}
            className="h-40 resize-none leading-7 input-box pl-4"
          ></textarea>
          <p className="mt-1 text-dark-grey text-sm text-right">
            {characterLimit - des.length} characters left
          </p>

          <p className="text-dark-grey mb-2 mt-9">
            Topics - (Helps is searching and ranking your blog post)
          </p>

          <div className="relative input-box pl-2 py-2 pb-4 h-auto">
            <input
              type="text"
              onKeyDown={handleKeyDown}
              placeholder="Topics"
              className="input-box sticky bg-white focus:bg-white top-0 left-0 pl-4 mb-3"
            />
            {tags.map((tag, i) => {
              return <Tag tag={tag} key={i} tagIndex={i} />;
            })}
          </div>
          <p className="mt-1 mb-4 text-dark-grey text-right">
            {tagLimit - tags.length} Tags left
          </p>

          <button onClick={handlePublish} className="btn-dark px-8">
            Publish
          </button>
        </div>
      </section>
    </AnimationWrapper>
  );
};

export default PublishForm;
