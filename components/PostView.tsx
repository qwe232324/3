import React from 'react';
import { BlogPost } from '../types';
import { formatDate } from '../utils';
import { ArrowLeft, Calendar, Tag, Flame } from 'lucide-react';

interface PostViewProps {
  post: BlogPost;
  onBack: () => void;
}

const PostView: React.FC<PostViewProps> = ({ post, onBack }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 md:py-16 animate-fade-in-up hardware-accel">
      <div className="mb-8">
        <button 
          onClick={onBack}
          className="group inline-flex items-center text-slate-500 hover:text-teal-600 transition-colors"
        >
          <div className="p-2.5 bg-white rounded-full shadow-sm mr-3 group-hover:shadow-md border border-slate-100 transition-all group-hover:-translate-x-1">
            <ArrowLeft className="w-5 h-5" />
          </div>
          <span className="font-medium text-lg">返回首页</span>
        </button>
      </div>

      <article className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 overflow-hidden hardware-accel border border-slate-100">
        {post.coverImage && (
          <div className="h-[40vh] md:h-[50vh] w-full overflow-hidden relative">
            <img 
              src={post.coverImage} 
              alt={post.title} 
              loading="lazy"
              className="w-full h-full object-cover animate-scale-in"
              style={{ animationDuration: '1.2s' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 text-white">
               <div className="flex items-center gap-2 mb-4">
                 {post.isHot && (
                   <span className="flex items-center bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                     <Flame className="w-3 h-3 mr-1 fill-white" /> 热门推荐
                   </span>
                 )}
               </div>
               <h1 className="text-3xl md:text-5xl font-bold leading-tight drop-shadow-lg mb-4">
                {post.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-white/90 text-sm md:text-base font-medium">
                <span className="flex items-center backdrop-blur-md bg-white/20 px-4 py-1.5 rounded-full">
                  <Calendar className="w-4 h-4 mr-2" />
                  {formatDate(post.createdAt)}
                </span>
                {post.tags.map(tag => (
                  <span key={tag} className="flex items-center backdrop-blur-md bg-teal-500/80 px-4 py-1.5 rounded-full">
                    <Tag className="w-3.5 h-3.5 mr-1.5" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="p-8 md:p-16">
          {!post.coverImage && (
             <div className="mb-12 text-center">
                <div className="flex justify-center gap-2 mb-6">
                  {post.isHot && (
                     <span className="flex items-center bg-red-50 text-red-500 px-3 py-1 rounded-full text-xs font-bold">
                       <Flame className="w-3 h-3 mr-1 fill-red-500" /> 热门
                     </span>
                  )}
                  {post.tags.map(tag => (
                    <span key={tag} className="px-3 py-1 bg-teal-50 text-teal-600 rounded-full text-sm font-medium">#{tag}</span>
                  ))}
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-slate-800 leading-tight mb-4">
                  {post.title}
                </h1>
                <div className="flex items-center justify-center text-slate-400 text-sm">
                  <Calendar className="w-4 h-4 mr-2" />
                  {formatDate(post.createdAt)}
                </div>
             </div>
          )}

          <div 
            className="prose prose-lg prose-slate prose-teal max-w-none text-slate-600 leading-loose prose-headings:text-slate-800 prose-headings:font-bold prose-p:mb-6 prose-img:rounded-2xl prose-img:shadow-xl"
            dangerouslySetInnerHTML={{ __html: post.content }} 
          />
          
          <div className="mt-16 pt-12 border-t border-slate-100 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-50 text-slate-300 mb-4">
               <div className="w-2 h-2 bg-teal-400 rounded-full animate-ping"></div>
            </div>
            <p className="text-slate-400 text-sm font-medium tracking-widest uppercase">End of Article</p>
          </div>
        </div>
      </article>
    </div>
  );
};

export default PostView;