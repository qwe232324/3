import React, { useState, useEffect, useCallback } from 'react';
import { BlogPost, BlogData, ViewMode } from './types';
import { formatDate, downloadJson, readJsonFile } from './utils';
import Editor from './components/Editor';
import SettingsModal from './components/SettingsModal';
import { 
  PenTool, 
  Download, 
  Upload, 
  Settings,
  Database,
  Trash2,
  Plus,
  Flame,
  Feather,
  ArrowLeft,
  LayoutDashboard
} from 'lucide-react';

const INITIAL_DATA: BlogData = {
  config: {
    blogName: "小草的病历",
    description: "时代局限下的病历：小草坚持自救，书写康复奇迹",
    socialLinks: []
  },
  posts: []
};

const AdminApp: React.FC = () => {
  // Cache First Strategy for Admin
  const [data, setData] = useState<BlogData>(() => {
    const saved = localStorage.getItem('blog_data');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return INITIAL_DATA;
  });

  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.MANAGE);
  const [currentPostId, setCurrentPostId] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string>('初始化...');
  const [showSettings, setShowSettings] = useState(false);

  // Load Data Strategy (Sync with Server)
  useEffect(() => {
    const syncData = async () => {
      try {
        let jsonUrl = './blog-data.json'; 
        let sourceLabel = '默认数据';
        let serverLastUpdated = 0;
        let serverData: BlogData | null = null;

        // Step 1: Scan /data/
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
                
                if (cleanFileName) {
                  jsonUrl = `./data/${cleanFileName}`;
                  sourceLabel = `自动抓取: ${cleanFileName}`;
                }
              }
            }
          }
        } catch (dirErr) {
          console.log("Auto-scan skipped:", dirErr);
        }

        // Step 2: Fetch Server Data
        const response = await fetch(`${jsonUrl}?v=${Date.now()}`);
        if (response.ok) {
          const jsonData = await response.json();
          if (jsonData && Array.isArray(jsonData.posts)) {
            serverData = jsonData;
            serverLastUpdated = jsonData.lastUpdated || 0;
          }
        }

        // Step 3: Compare with Local
        const saved = localStorage.getItem('blog_data');
        let localData: BlogData | null = null;
        if (saved) {
           try { localData = JSON.parse(saved); } catch(e) {}
        }

        const localLastUpdated = localData?.lastUpdated || 0;

        if (localData && localLastUpdated > serverLastUpdated) {
           setData(localData);
           setDataSource(`本地缓存 (新于服务器)`);
        } else if (serverData) {
           setData(serverData);
           setDataSource(sourceLabel);
           // Update local cache if server is newer/different and we are just syncing
           localStorage.setItem('blog_data', JSON.stringify(serverData));
        } else if (localData) {
           // Fallback to what we have
           setDataSource('本地缓存');
        } else {
           setDataSource('初始数据');
        }

      } catch (e) {
        console.log("Error loading data:", e);
        setDataSource('本地缓存 (离线)');
      }
    };
    syncData();
  }, []);

  // Persist Changes
  useEffect(() => {
    try {
      localStorage.setItem('blog_data', JSON.stringify(data));
    } catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        alert("【警告】本地存储空间已满！\n请删除部分大图或导出数据备份。");
      }
    }
  }, [data]);

  const handleSavePost = useCallback((post: BlogPost) => {
    setData(prev => {
      const existingIndex = prev.posts.findIndex(p => p.id === post.id);
      let newPosts = [...prev.posts];
      if (existingIndex >= 0) {
        newPosts[existingIndex] = post;
      } else {
        newPosts = [post, ...newPosts];
      }
      return { 
        ...prev, 
        posts: newPosts,
        lastUpdated: Date.now() 
      };
    });
    setTimeout(() => {
      setViewMode(ViewMode.MANAGE); 
      setCurrentPostId(null);
    }, 1500); 
  }, []);

  const handleDeletePost = useCallback((id: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    if (window.confirm('确定要删除这篇文章吗？')) {
        if (currentPostId === id) {
            setCurrentPostId(null);
            setViewMode(ViewMode.MANAGE);
        }

        setData(prev => ({
          ...prev,
          posts: prev.posts.filter(p => p.id !== id),
          lastUpdated: Date.now()
        }));
    }
  }, [currentPostId]);

  const handleSaveConfig = useCallback((newConfig: BlogData['config']) => {
    setData(prev => ({
      ...prev,
      config: newConfig,
      lastUpdated: Date.now()
    }));
  }, []);

  const handleExport = () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const filename = `blog-${dateStr}.json`;
    downloadJson(data, filename);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const importedData = await readJsonFile(file);
      if (importedData && Array.isArray(importedData.posts)) {
        const mergedData: BlogData = {
          config: {
            blogName: importedData.config?.blogName || INITIAL_DATA.config.blogName,
            description: importedData.config?.description || INITIAL_DATA.config.description,
            socialLinks: importedData.config?.socialLinks || INITIAL_DATA.config.socialLinks
          },
          posts: importedData.posts.map((p: any) => ({
             ...p,
             tags: Array.isArray(p.tags) ? p.tags : [],
             updatedAt: p.updatedAt || Date.now(),
             createdAt: p.createdAt || Date.now(),
             isHot: !!p.isHot
          })),
          lastUpdated: Date.now()
        };
        setData(mergedData);
        setDataSource('刚刚导入');
        alert(`数据导入成功！\n共加载 ${mergedData.posts.length} 篇文章。`);
      } else {
        alert('导入失败：文件格式不正确。');
      }
    } catch (err) {
      alert('导入失败：无法读取文件内容。');
    } finally {
      e.target.value = '';
    }
  };

  const renderManager = () => (
    <div className="max-w-6xl mx-auto px-6 py-12 animate-fade-in-up pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-teal-500 rounded-xl shadow-lg shadow-teal-500/20">
            <LayoutDashboard className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-800 font-serif">后台管理</h1>
            <p className="text-slate-400 text-sm mt-1">管理您的博客内容和设置</p>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <a href="/" target="_blank" className="flex items-center px-4 py-2.5 bg-white text-slate-600 rounded-full shadow hover:text-teal-600 transition-colors border border-slate-100 text-sm font-medium">
             <ArrowLeft className="w-4 h-4 mr-2" /> 预览博客
          </a>
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center px-4 py-2.5 bg-white text-slate-600 rounded-full shadow hover:text-teal-600 transition-colors border border-slate-100 text-sm font-medium"
          >
            <Settings className="w-4 h-4 mr-2" /> 站点设置
          </button>
           <button 
              onClick={handleExport}
              className="flex items-center px-4 py-2.5 bg-white text-slate-600 rounded-full shadow hover:text-teal-600 transition-colors border border-slate-100 text-sm font-medium"
            >
              <Download className="w-4 h-4 mr-2" /> 导出数据
            </button>
            <label className="flex items-center px-4 py-2.5 bg-white text-slate-600 rounded-full shadow hover:text-teal-600 transition-colors border border-slate-100 text-sm font-medium cursor-pointer">
              <Upload className="w-4 h-4 mr-2" /> 导入备份
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
            </label>
        </div>
      </div>
      
      {/* Stats / New Post Action */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
         <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
            <div>
               <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">文章总数</div>
               <div className="text-3xl font-black text-slate-800">{data.posts.length}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-full text-slate-400"><Database className="w-6 h-6"/></div>
         </div>
         <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
            <div>
               <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">当前数据源</div>
               <div className="text-sm font-bold text-teal-600 truncate max-w-[150px]" title={dataSource}>{dataSource}</div>
            </div>
            <div className="p-3 bg-teal-50 rounded-full text-teal-500"><LayoutDashboard className="w-6 h-6"/></div>
         </div>
         <button 
            onClick={() => { setCurrentPostId(null); setViewMode(ViewMode.EDITOR_NEW); }}
            className="bg-teal-500 hover:bg-teal-600 text-white p-6 rounded-2xl shadow-lg shadow-teal-500/20 flex items-center justify-center gap-3 transition-all hover:scale-[1.02] active:scale-95 group"
         >
            <div className="p-2 bg-white/20 rounded-full group-hover:bg-white/30 transition-colors">
              <Plus className="w-6 h-6" />
            </div>
            <span className="text-lg font-bold">写新文章</span>
         </button>
      </div>

      {/* Post List */}
      <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden">
        {data.posts.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center justify-center text-slate-400">
            <Feather className="w-12 h-12 mb-4 text-slate-200" />
            <p className="text-lg">暂无文章，开始创作吧！</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-sm uppercase tracking-wider font-medium">
                  <th className="px-8 py-5">标题</th>
                  <th className="px-6 py-5">发布时间</th>
                  <th className="px-6 py-5 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.posts.map((post) => (
                  <tr 
                    key={post.id} 
                    className="group hover:bg-teal-50/30 transition-colors"
                  >
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-2 mb-1">
                        {post.isHot && <Flame className="w-4 h-4 text-red-500 fill-red-500" />}
                        <div className="font-bold text-slate-800 text-lg group-hover:text-teal-700 transition-colors font-serif">
                          {post.title}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {post.tags.map(tag => (
                          <span key={tag} className="text-xs px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">#{tag}</span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-slate-500 font-medium whitespace-nowrap">
                      {formatDate(post.createdAt)}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => { setCurrentPostId(post.id); setViewMode(ViewMode.EDITOR); }}
                          title="编辑"
                          className="p-2 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-full transition-all"
                        >
                          <PenTool className="w-5 h-5" />
                        </button>
                        <button
                          onClick={(e) => handleDeletePost(post.id, e)}
                          title="删除"
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all z-10 relative"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-800 selection:bg-teal-100 selection:text-teal-800 pb-20">
      
      {viewMode === ViewMode.MANAGE && renderManager()}

      {(viewMode === ViewMode.EDITOR || viewMode === ViewMode.EDITOR_NEW) && (
        <Editor 
          post={viewMode === ViewMode.EDITOR ? data.posts.find(p => p.id === currentPostId) : null}
          onSave={handleSavePost}
          onCancel={() => setViewMode(ViewMode.MANAGE)}
          onDelete={(id) => handleDeletePost(id)}
        />
      )}

      {showSettings && (
        <SettingsModal 
          config={data.config} 
          onClose={() => setShowSettings(false)} 
          onSave={handleSaveConfig} 
        />
      )}
    </div>
  );
};

export default AdminApp;