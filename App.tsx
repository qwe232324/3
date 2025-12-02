import React, { useState, useEffect } from 'react';
import { BlogData, ViewMode, SocialLink } from './types';
import { formatDate } from './utils';
import PostView from './components/PostView';
import { 
  ChevronRight,
  Clock,
  Feather,
  Flame
} from 'lucide-react';

const INITIAL_DATA: BlogData = {
  config: {
    blogName: "小草的病历",
    description: "时代局限下的病历：小草坚持自救，书写康复奇迹",
    socialLinks: [
      { id: '1', name: 'Github', url: '#', iconUrl: 'https://cdn.simpleicons.org/github/14b8a6' },
      { id: '2', name: 'Email', url: '#', iconUrl: 'https://cdn.simpleicons.org/gmail/14b8a6' }
    ]
  },
  posts: []
};

// Memoized Logo Component
const LeafLogo = React.memo(() => (
  <div className="inline-block relative group cursor-default">
    <div className="absolute -inset-1 bg-gradient-to-r from-teal-400 to-emerald-400 rounded-full blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
    <div className="relative flex items-center justify-center w-20 h-20 mx-auto bg-white rounded-2xl shadow-xl mb-6 transform group-hover:rotate-12 transition-all duration-500 ease-out">
      <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-14 h-14">
          <defs>
              <path id="leaf-shape" d="M 0 0 C -10 -30 -50 -30 -50 -60 C -50 -90 -10 -90 0 -70 C 10 -90 50 -90 50 -60 C 50 -30 10 -30 0 0 Z" />
              <linearGradient id="leaf-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#20e3b2" stopOpacity="1" />
                  <stop offset="50%" stopColor="#00c49f" stopOpacity="1" />
                  <stop offset="100%" stopColor="#00a383" stopOpacity="1" />
              </linearGradient>
              <path id="leaf-highlight" d="M 0 0 C -10 -30 -50 -30 -50 -60 C -50 -90 -10 -90 0 -70 L 0 0 Z" fill="rgba(255,255,255,0.15)" />
          </defs>
          <path d="M 100 100 Q 100 160 115 190" stroke="#00b08e" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(100, 100)">
              <g transform="translate(0, -5)"> 
                  <use href="#leaf-shape" fill="url(#leaf-gradient)" />
                  <use href="#leaf-highlight" />
              </g>
              <g transform="rotate(120) translate(0, -5)">
                  <use href="#leaf-shape" fill="url(#leaf-gradient)" />
                  <use href="#leaf-highlight" />
              </g>
              <g transform="rotate(240) translate(0, -5)">
                  <use href="#leaf-shape" fill="url(#leaf-gradient)" />
                  <use href="#leaf-highlight" />
              </g>
          </g>
      </svg>
    </div>
  </div>
));

const getTitleColor = (index: number) => {
  const colors = [
    '#14b8a6', '#0d9488', '#10b981', '#059669', '#0f766e', '#334155'
  ];
  return colors[index % colors.length];
};

// Footer Component
const SocialFooter: React.FC<{ links: SocialLink[] }> = React.memo(({ links }) => {
  if (!links || links.length === 0) return null;

  return (
    <footer className="w-full py-12 bg-white mt-12 border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-6 flex flex-col items-center">
        <div className="flex flex-wrap justify-center gap-6 md:gap-8">
          {links.map(link => (
            <a 
              key={link.id} 
              href={link.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-2 transition-transform hover:-translate-y-1"
            >
              <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center shadow-sm group-hover:shadow-md transition-all">
                <img 
                  src={link.iconUrl} 
                  alt={link.name} 
                  loading="lazy"
                  className="w-6 h-6 object-contain opacity-70 group-hover:opacity-100 transition-opacity" 
                />
              </div>
              <span className="text-xs font-medium text-slate-400 group-hover:text-teal-600">{link.name}</span>
            </a>
          ))}
        </div>
        <div className="mt-8 text-slate-300 text-xs">
          © {new Date().getFullYear()} All Rights Reserved.
        </div>
      </div>
    </footer>
  );
});

const App: React.FC = () => {
  const [data, setData] = useState<BlogData>(() => {
    // 1. Instant Cache Load
    const saved = localStorage.getItem('blog_data');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return INITIAL_DATA;
  });
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.HOME);
  const [currentPostId, setCurrentPostId] = useState<string | null>(null);

  // Optimized Background Sync Strategy
  useEffect(() => {
    const syncData = async () => {
      try {
        let jsonUrl = './blog-data.json'; 
        let serverData: BlogData | null = null;
        let serverLastUpdated = 0;

        // Scan /data/ folder logic in background
        try {
          const dirResponse = await fetch(`./data/?v=${Date.now()}`);
          if (dirResponse.ok) {
            const text = await dirResponse.text();
            if (text.includes('<!DOCTYPE html>') || text.includes('<html>')) {
              const parser = new DOMParser();
              const doc = parser.parseFromString(text, 'text/html');
              const links = Array.from(doc.querySelectorAll('a'));
              const jsonFiles = links
                .map(link => link.getAttribute('href'))
                .filter(href => href && href.toLowerCase().endsWith('.json'))
                .map(href => decodeURIComponent(href!)); 

              if (jsonFiles.length > 0) {
                jsonFiles.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
                const latestFile = jsonFiles[jsonFiles.length - 1];
                const cleanFileName = latestFile.split('/').pop(); 
                if (cleanFileName) jsonUrl = `./data/${cleanFileName}`;
              }
            }
          }
        } catch (dirErr) {
          // Ignore directory scan errors
        }

        const response = await fetch(`${jsonUrl}?v=${Date.now()}`);
        if (response.ok) {
          const jsonData = await response.json();
          if (jsonData && Array.isArray(jsonData.posts)) {
            serverData = jsonData;
            serverLastUpdated = jsonData.lastUpdated || 0;
          }
        }

        // 3. Update if Server is newer
        const localLastUpdated = data.lastUpdated || 0;
        
        if (serverData && serverLastUpdated > localLastUpdated) {
            setData(serverData);
            // Sync to local storage for next time
            localStorage.setItem('blog_data', JSON.stringify(serverData));
        }

      } catch (e) {
        // Network failure, stick with cache
      }
    };
    syncData();
  }, []);

  const renderHome = () => (
    <div className="max-w-6xl mx-auto px-6 py-12 md:py-20 animate-fade-in-up">
      <div className="flex justify-center relative items-center mb-24">
         <div className="text-center relative z-10">
          <LeafLogo />
          <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-4 hardware-accel font-theme select-none cursor-default">
            {data.config.blogName.split('').map((char, index) => (
              <span key={index} className="inline-block animate-sway hardware-accel" style={{ color: getTitleColor(index), animationDelay: `${index * 0.15}s` }}>
                {char}
              </span>
            ))}
          </h1>
          <p className="text-slate-400 text-lg md:text-xl font-light tracking-wide max-w-2xl mx-auto font-serif">
            {data.config.description}
          </p>
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 mb-12">
        {data.posts.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-32 text-slate-400 bg-white/50 rounded-[2rem] border-2 border-dashed border-slate-200">
            <Feather className="w-12 h-12 mb-4 text-slate-200" />
            <p className="text-lg font-medium">暂无文章</p>
          </div>
        ) : (
          data.posts.map((post, index) => (
            <div 
              key={post.id}
              onClick={() => { setCurrentPostId(post.id); setViewMode(ViewMode.POST); }}
              className={`group relative bg-white rounded-[1.5rem] overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-teal-900/10 transition-all duration-500 cursor-pointer border border-slate-100 flex flex-col h-full animate-fade-in-up hardware-accel hover:-translate-y-2`}
              style={{ animationDelay: `${index * 80}ms` }}
            >
              {post.isHot && (
                <div className="absolute top-4 right-4 z-10 flex items-center gap-1 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-lg shadow-red-500/30 animate-shake">
                  <Flame className="w-3.5 h-3.5 fill-white" />
                  <span>热门推荐</span>
                </div>
              )}

              {post.coverImage && (
                <div className="h-56 overflow-hidden img-zoom-container relative">
                  <img src={post.coverImage} alt={post.title} loading="lazy" className="w-full h-full object-cover img-zoom" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
              )}
              <div className="p-7 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-3">
                   <div className="flex items-center gap-2 text-xs font-bold text-teal-600 tracking-wider uppercase">
                    {post.tags[0] && <span>#{post.tags[0]}</span>}
                   </div>
                </div>
                
                <h3 className="text-xl font-bold text-slate-800 mb-3 group-hover:text-teal-600 transition-colors line-clamp-2 leading-snug font-serif">
                  {post.title}
                </h3>
                <p className="text-slate-500 text-sm mb-6 line-clamp-3 leading-relaxed flex-1">
                  {post.excerpt}
                </p>
                <div className="flex justify-between items-center mt-auto pt-4 border-t border-slate-50 text-slate-400 text-xs font-medium">
                  <div className="flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1.5" />
                    <span>{formatDate(post.createdAt)}</span>
                  </div>
                  <span className="flex items-center text-teal-500 font-bold opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                    阅读全文 <ChevronRight className="w-4 h-4 ml-1" />
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <SocialFooter links={data.config.socialLinks || []} />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 selection:bg-teal-100 selection:text-teal-800 pb-20">
      {viewMode === ViewMode.HOME && renderHome()}
      
      {viewMode === ViewMode.POST && currentPostId && (
        <PostView 
          post={data.posts.find(p => p.id === currentPostId)!} 
          onBack={() => setViewMode(ViewMode.HOME)} 
        />
      )}
    </div>
  );
};

export default App;