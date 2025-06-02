import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast, Toaster } from 'react-hot-toast';
import AnimationWrapper from '../common/page-animation';
import { gun, user } from '../common/gun';
import { uploadImageToPinata } from '../common/pinata';
import EditorJS from '@editorjs/editorjs';
import { tools } from '../components/tools.component';
import defaultBanner from '../imgs/postbanner.png';
import logo from '../imgs/logo.png';

const EditPost = () => {
  const { postId } = useParams();
  const [post, setpost] = useState(null);
  const [title, setTitle] = useState('');
  const [banner, setBanner] = useState('');
  const [des, setDes] = useState('');
  const [tags, setTags] = useState([]);
  const [category, setCategory] = useState('');
  const [content, setContent] = useState({ blocks: [] });

  const editorRef = useRef(null);
  const editorHolderRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchpost = async () => {
      const postRef = gun.get(`post/${postId}`);
      const fetchedpost = await new Promise((resolve) => postRef.once(resolve));
      if (!fetchedpost) return toast.error('post not found.');

      const blocks = [];
      postRef
        .get('blocks')
        .map()
        .once((block) => block && blocks.push(block));
      postRef
        .get('tags')
        .map()
        .once((tag) => tag && setTags((prev) => [...prev, tag]));

      setpost(fetchedpost);
      setTitle(fetchedpost.title || '');
      setBanner(fetchedpost.banner || '');
      setDes(fetchedpost.des || '');
      setCategory(fetchedpost.category || '');
      setContent({ blocks });
    };

    fetchpost();
  }, [postId]);

  useEffect(() => {
    if (!editorRef.current && editorHolderRef.current) {
      editorRef.current = new EditorJS({
        holder: editorHolderRef.current,
        tools,
        data: content,
        placeholder: 'Write something awesome...',
        onReady: () => console.log('Editor ready'),
      });
    }
    return () => {
      if (editorRef.current?.destroy) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
    };
  }, [content]);

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const toastId = toast.loading('Uploading...');
    const url = await uploadImageToPinata(file);
    toast.dismiss(toastId);

    if (url) {
      toast.success('Banner uploaded');
      setBanner(url);
    }
  };

  const handleDelete = () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;

    const postRef = gun.get(`post/${postId}`);
    postRef
      .get('blocks')
      .map()
      .once((_, key) => postRef.get('blocks').get(key).put(null));
    postRef
      .get('tags')
      .map()
      .once((_, key) => postRef.get('tags').get(key).put(null));
    postRef.get('author').put(null);
    postRef.put(null);

    toast.success('Post deleted');
    setTimeout(() => navigate('/'), 800);
  };

  const handleUpdate = async () => {
    if (!title || !banner || !des)
      return toast.error('All fields are required');

    const editorData = await editorRef.current.save();
    const cleanBlocks = editorData.blocks.map((block, i) => ({
      ...block,
      order: i,
      data:
        block.type === 'image' && typeof block.data?.file === 'object'
          ? { ...block.data, file: block.data.file.url }
          : block.data,
    }));

    const postMeta = {
      ...post,
      title,
      banner,
      des,
      category,
      blockCount: cleanBlocks.length,
      updatedAt: new Date().toISOString(),
    };

    const postRef = gun.get(`post/${postId}`);
    postRef.put(postMeta);
    postRef
      .get('blocks')
      .map()
      .once((_, key) => postRef.get('blocks').get(key).put(null));
    cleanBlocks.forEach((block) => postRef.get('blocks').set(block));

    toast.success('Post updated');
    setTimeout(() => navigate('/'), 1000);
  };

  if (!post) return <p className="text-center py-20">Loading...</p>;

  return (
    <>
      <Toaster />
      <nav className="navbar">
        <img src={logo} alt="Logo" className="w-28" />
        <p className="font-semibold text-lg flex-grow text-center">Edit Post</p>
        <div className="flex gap-4">
          <button onClick={handleUpdate} className="btn-dark">
            Update
          </button>
          <button onClick={handleDelete} className="btn-light text-red-500">
            Delete
          </button>
        </div>
      </nav>

      <AnimationWrapper>
        <section className="px-4 py-6 max-w-[900px] mx-auto">
          <div className="mb-6">
            <label htmlFor="bannerInput">
              <img
                src={banner || defaultBanner}
                alt="Banner"
                className="w-full object-cover aspect-video border rounded cursor-pointer"
              />
              <input
                id="bannerInput"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleBannerUpload}
              />
            </label>
          </div>

          <textarea
            className="w-full text-4xl font-semibold resize-none mb-4"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
          />

          <textarea
            className="w-full text-base resize-none mb-4"
            value={des}
            onChange={(e) => setDes(e.target.value)}
            placeholder="Short description"
          />

          <div
            ref={editorHolderRef}
            className="border rounded p-4 bg-white shadow"
          />
        </section>
      </AnimationWrapper>
    </>
  );
};

export default EditPost;
