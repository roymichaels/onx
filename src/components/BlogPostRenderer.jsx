import React from 'react';
import DOMPurify from 'dompurify';

const BlogPostRenderer = ({ blocks }) => {
  if (!Array.isArray(blocks)) {
    console.log('Blocks not an array:', blocks);
    return null;
  }

  console.log('Received blocks:', blocks);

  const sortedBlocks = [...blocks].sort(
    (a, b) => (a.order || 0) - (b.order || 0)
  );

  const renderBlock = (block, i) => {
    console.log('Rendering block:', block);

    if (!block || typeof block !== 'object') {
      console.log('Invalid block:', block);
      return null;
    }

    const { type, data } = block;

    if (!type || !data) {
      console.log('Missing type or data:', block);
      return null;
    }

    try {
      switch (type.toLowerCase()) {
        case 'paragraph':
          if (!data.text) return null;
          return (
            <p
              key={i}
              className="text-base leading-7 whitespace-pre-line [&_a]:text-blue-600 [&_a]:underline"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(data.text),
              }}
            />
          );

        case 'header':
          if (!data.text) return null;
          const level = parseInt(data.level) || 2;
          const Tag = `h${Math.min(Math.max(level, 1), 6)}`;
          return (
            <Tag key={i} className="font-bold text-xl my-2">
              {data.text}
            </Tag>
          );

        case 'image':
          const imageUrl =
            typeof data.file === 'string'
              ? data.file
              : data.file?.url || data.url || '';
          if (!imageUrl) {
            console.log('No image URL found:', data);
            return null;
          }
          return (
            <div key={i} className="my-4">
              <img
                src={imageUrl}
                alt={data.caption || 'Blog image'}
                className="w-full rounded-md"
              />
              {data.caption && (
                <p className="text-sm text-center text-gray-500 mt-1">
                  {data.caption}
                </p>
              )}
            </div>
          );

        case 'video':
          const videoUrl = data.file?.url || data.url || '';
          if (!videoUrl) {
            console.log('No video URL found:', data);
            return null;
          }
          return (
            <div key={i} className="my-4">
              <video src={videoUrl} controls className="w-full rounded-md" />
              {data.caption && (
                <p className="text-sm text-center text-gray-500 mt-1">
                  {data.caption}
                </p>
              )}
            </div>
          );

        case 'list':
          if (!Array.isArray(data.items)) return null;
          const ListTag = data.style === 'ordered' ? 'ol' : 'ul';
          return (
            <ListTag
              key={i}
              className={`list-inside ${
                data.style === 'ordered' ? 'list-decimal' : 'list-disc'
              } ml-4 space-y-1`}
            >
              {data.items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ListTag>
          );

        case 'quote':
          if (!data.text) return null;
          return (
            <blockquote
              key={i}
              className="border-l-4 border-gray-400 pl-4 italic text-gray-600"
            >
              <p>{data.text}</p>
              {data.caption && (
                <footer className="text-sm text-gray-500 mt-1">
                  — {data.caption}
                </footer>
              )}
            </blockquote>
          );

        case 'code':
          if (!data.code) return null;
          return (
            <pre
              key={i}
              className="bg-gray-100 p-3 rounded text-sm overflow-auto"
            >
              <code>{data.code}</code>
            </pre>
          );

        case 'delimiter':
          return (
            <div key={i} className="text-center my-4">
              <hr className="border-t-2 border-gray-300 w-1/2 mx-auto" />
            </div>
          );

        case 'table':
          if (!Array.isArray(data.content)) return null;
          return (
            <div key={i} className="overflow-x-auto">
              <table className="table-auto border-collapse border border-gray-300 my-4 w-full">
                <tbody>
                  {data.content.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {Array.isArray(row) &&
                        row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="border border-gray-300 px-3 py-1 text-sm"
                          >
                            {cell}
                          </td>
                        ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );

        default:
          console.log('Unknown block type:', type);
          return null;
      }
    } catch (err) {
      console.error('Error rendering block:', err);
      return (
        <pre key={i} className="text-red-700 bg-red-100 p-2">
          Error rendering content: {err.message}
        </pre>
      );
    }
  };

  return (
    <div className="blog-renderer space-y-6 text-base leading-7 md:text-lg md:leading-8">
      {sortedBlocks.length === 0 ? (
        <p className="text-gray-500 text-center">No content to display.</p>
      ) : (
        sortedBlocks.map(renderBlock)
      )}
    </div>
  );
};

export default BlogPostRenderer;
