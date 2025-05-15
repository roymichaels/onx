import { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../imgs/logo.png';
import AnimationWrapper from '../common/page-animation';
import defaultBanner from '../imgs/blogbanner.png';
import { uploadImageToPinata } from '../common/pinata';
import { Toaster, toast } from 'react-hot-toast';
import { EditorContext } from '../pages/editor.pages';
import EditorJS from '@editorjs/editorjs';
import { tools } from '../components/tools.component';
import { nanoid } from 'nanoid';
import { user } from '../common/gun';

const BlogEditor = () => {
  const textEditorRef = useRef(null);
  const editorContainerRef = useRef(null);

  let {
    blog,
    blog: { title, banner, content },
    setBlog,
    setEditorState,
    setTextEditor,
  } = useContext(EditorContext);

  useEffect(() => {
    // Only create if not created AND the container div is rendered
    if (!textEditorRef.current && editorContainerRef.current) {
      textEditorRef.current = new EditorJS({
        holder: editorContainerRef.current,
        data: content,
        tools: tools,
        placeholder: 'Write...',
        onReady: () => setTextEditor(textEditorRef.current),
      });
    }
    return () => {
      // Only destroy if instance exists and has destroy function
      if (
        textEditorRef.current &&
        typeof textEditorRef.current.destroy === 'function'
      ) {
        textEditorRef.current.destroy();
        textEditorRef.current = null;
        setTextEditor({ isReady: false });
      }
    };
    // eslint-disable-next-line
  }, []);

  const handleBannerUpload = async (e) => {
    let loadingToast = toast.loading('Uploading...');
    const file = e.target.files?.[0];
    if (!file) {
      toast.dismiss(loadingToast);
      return;
    }
    const url = await uploadImageToPinata(file);
    if (url) {
      toast.dismiss(loadingToast);
      toast.success('Image Uploaded');
      setBlog({ ...blog, banner: url });
    }
  };

  const handleTitleKeyDown = (e) => {
    if (e.keyCode === 13) e.preventDefault();
  };

  const handleTitleChange = (e) => {
    let input = e.target;
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 'px';
    setBlog({ ...blog, title: input.value });
  };

  const handleError = (e) => {
    e.currentTarget.src = defaultBanner;
    toast.error('Image failed to load, fallback used.');
  };

  // Only set new content AFTER we get it, then switch state
  const handlePublishEvent = async () => {
    if (!banner?.length)
      return toast.error('Upload a blog banner in order to publish');
    if (!title?.length)
      return toast.error('Upload a blog title in order to publish');
    if (textEditorRef.current?.isReady) {
      const data = await textEditorRef.current.save();
      if (data.blocks.length) {
        setBlog((prev) => {
          setTimeout(() => setEditorState('publish'), 0);
          return { ...prev, content: data };
        });
      } else {
        return toast.error('Write some content in order to publish');
      }
    }
  };

  const handleSaveDraft = async () => {
    if (!title.trim()) return toast.error('Title is required to save a draft');
    try {
      const draftID = blog.blog_id || nanoid();
      const editorData = await textEditorRef.current.save();
      setBlog((prev) => ({ ...prev, content: editorData }));

      const draftMeta = {
        blog_id: draftID,
        title: blog.title || '',
        banner: blog.banner || '',
        des: blog.des || '',
        createdAt: new Date().toISOString(),
        authorUsername: user.is.alias,
        authorPub: user.is.pub,
        isDraft: true,
      };

      const draftRef = gun.get(`draft/${draftID}`);
      draftRef.put(draftMeta);
      editorData.blocks.forEach((block, i) => {
        const blockID = `${draftID}-${i}`;
        draftRef.get('blocks').get(blockID).put({
          type: block.type,
          data: block.data,
        });
      });
      const userRef = gun.get(`user/${user.is.alias}`);
      userRef.get('drafts').set(draftRef);
      draftRef.get('author').put(userRef);

      toast.success('Draft saved!');
      setTimeout(() => navigate('/'), 1000);
    } catch (err) {
      toast.error('Failed to save draft.');
    }
  };

  return (
    <>
      <nav className="navbar">
        <Link to="/" className="flex-none w-32">
          <img src={logo} className="h-16 w-16" />
        </Link>
        <p className="max-md:hidden text-black line-clamp-1 w-full">
          {title?.length ? title : 'New Blog'}
        </p>
        <div className="flex gap-4 ml-auto">
          <button className="btn-dark py-2" onClick={handlePublishEvent}>
            Publish
          </button>
          <button onClick={handleSaveDraft} className="btn-light py-2">
            Save Draft
          </button>
        </div>
      </nav>
      <Toaster />
      <AnimationWrapper>
        <section>
          <div className="mx-auto max-w-[900px] w-full">
            <div className="relative aspect-video bg-white border-4 border-grey hover:opacity-80">
              <label htmlFor="uploadBanner">
                <img
                  src={banner || defaultBanner}
                  alt="Banner Preview"
                  className="z-20 object-cover w-full h-full"
                  onError={handleError}
                />
                <input
                  id="uploadBanner"
                  type="file"
                  accept=".png, .jpg, .jpeg, .webp"
                  hidden
                  onChange={handleBannerUpload}
                />
              </label>
            </div>
            <textarea
              defaultValue={title}
              placeholder="Blog Title"
              className="text-4xl font-medium w-full h-20 outline-none resize-none mt-10 leading-tight placeholder:opacity-40"
              onKeyDown={handleTitleKeyDown}
              onChange={handleTitleChange}
            ></textarea>
            <hr className="w-full opacity-10 my-5" />
            {/* Here's the correct way: use a ref to the actual DOM node */}
            <div ref={editorContainerRef} className="font-gelasio"></div>
          </div>
        </section>
      </AnimationWrapper>
    </>
  );
};

export default BlogEditor;
