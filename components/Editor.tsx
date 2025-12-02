import React, { useState, useRef, useEffect } from 'react';
import { BlogPost } from '../types';
import { generateId, convertDocxToHtml, autoLinkHtml } from '../utils';
import { 
  Save, 
  ArrowLeft, 
  Upload, 
  Image as ImageIcon, 
  X,
  FileText,
  Type,
  Sparkles,
  Trash2,
  Loader2,
  Flame
} from 'lucide-react';

interface EditorProps {
  post?: BlogPost | null;
  onSave: (post: BlogPost) => void;
  onCancel: () => void;
  onDelete: (id: string) => void;
}

const Editor: React.FC<EditorProps> = ({ post, onSave, onCancel, onDelete }) => {
  const [title, setTitle] = useState(post?.title || '');
  const [content, setContent] = useState(post?.content || '');
  const [tags, setTags] = useState<string[]>(post?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [coverImage, setCoverImage] = useState<string | undefined>(post?.coverImage);
  const [isHot, setIsHot] = useState<boolean>(post?.isHot || false);
  const contentEditableRef = useRef<HTMLDivElement>(null);

  // Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (contentEditableRef.current) {
      if (contentEditableRef.current.innerHTML !== content) {
        contentEditableRef.current.innerHTML = content;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDocxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadProgress(0);
    setUploadStatus('正在读取文件...');

    const reader = new FileReader();

    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percent);
      }
    };

    reader.onload = async (event) => {
      try {
        setUploadProgress(100);
        setUploadStatus('正在转换格式...');
        
        // Slight delay to allow UI to render 100%
        await new Promise(resolve => setTimeout(resolve, 100));

        const arrayBuffer = event.target?.result as ArrayBuffer;
        const result = await convertDocxToHtml(arrayBuffer);
        
        const newContent = (content + result.value).trim();
        setContent(newContent);
        if (contentEditableRef.current) {
          contentEditableRef.current.innerHTML = newContent;
        }

        // Check size
        if (newContent.length > 2 * 1024 * 1024) {
          alert("警告：文档包含大量内容或大图片，可能会导致保存失败。\n建议移除大图或手动上传封面。");
        }

        setUploadStatus('导入成功！');
        setTimeout(() => setIsUploading(false), 1500);
      } catch (error) {
        console.error(error);
        alert('导入Word文档失败，请确保格式正确。');
        setIsUploading(false);
      }
    };

    reader.onerror = () => {
      alert("文件读取失败");
      setIsUploading(false);
    };

    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCoverImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = () => {
    if (!title.trim()) {
      alert('请输入文章标题');
      return;
    }

    let currentContent = contentEditableRef.current?.innerHTML || '';
    
    // Size Check (~4MB limit for safety)
    const sizeInBytes = new Blob([currentContent]).size;
    if (sizeInBytes > 4 * 1024 * 1024) {
       alert(`文章过大 (${(sizeInBytes / 1024 / 1024).toFixed(2)}MB)，超过浏览器存储限制。\n请删除部分图片或使用更小的图片。`);
       return;
    }

    currentContent = autoLinkHtml(currentContent);

    const newPost: BlogPost = {
      id: post?.id || generateId(),
      title,
      content: currentContent,
      excerpt: currentContent.replace(/<[^>]+>/g, '').substring(0, 120) + '...',
      tags,
      coverImage,
      isHot, // Save hot status
      createdAt: post?.createdAt || Date.now(),
      updatedAt: Date.now()
    };

    onSave(newPost);
    setShowToast(true);
  };

  const handleDelete = () => {
    if (post && post.id) {
      if (window.confirm('确定要删除这篇文章吗？此操作无法撤销。')) {
        onDelete(post.id);
      }
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  if (showToast) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50 bg-white/50 backdrop-blur-sm animate-fade-in-up">
        <div className="bg-white rounded-2xl shadow-2xl p-8 flex flex-col items-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
             <Save className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">发布成功！</h3>
          <p className="text-slate-500">正在返回管理列表...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-fade-in-up hardware-accel pb-20">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 sticky top-4 z-20 glass p-4 rounded-2xl shadow-sm transition-all duration-300">
        <button 
          onClick={onCancel}
          className="flex items-center text-slate-500 hover:text-teal-600 transition-colors font-medium mb-4 md:mb-0"
        >
          <ArrowLeft className="w-5 h-5 mr-1" />
          返回列表
        </button>
        <div className="flex items-center space-x-3">
          {post && (
            <button
              onClick={handleDelete}
              className="flex items-center px-4 py-2 bg-white text-red-500 rounded-full hover:bg-red-50 border border-red-100 hover:border-red-200 transition-all duration-300 font-medium mr-2"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              删除文章
            </button>
          )}
          <button
            onClick={handleSave}
            className="flex items-center px-6 py-2 bg-teal-500 text-white rounded-full hover:bg-teal-600 hover:shadow-lg hover:shadow-teal-500/30 hover:scale-105 active:scale-95 transition-all duration-300 font-bold"
          >
            <Save className="w-4 h-4 mr-2" />
            发布文章
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Editor Area */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-3xl shadow-xl p-8 border border-slate-100 hardware-accel">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="请输入文章标题..."
              className="w-full text-3xl md:text-4xl font-bold text-slate-800 placeholder-slate-300 border-none outline-none bg-transparent mb-6 font-serif"
            />
            
            <div className="flex flex-col gap-4 mb-6 pb-6 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <label className={`flex items-center px-4 py-2.5 bg-slate-50 text-slate-600 rounded-xl cursor-pointer hover:bg-teal-50 hover:text-teal-600 transition-all text-sm font-medium whitespace-nowrap group ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                  {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin"/> : <FileText className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />}
                  导入 Word 文档 (.docx)
                  <input 
                    type="file" 
                    accept=".docx" 
                    className="hidden" 
                    onChange={handleDocxUpload}
                    disabled={isUploading}
                  />
                </label>
                <div className="text-xs text-slate-400">
                  提示：如需保留Word字体颜色，建议直接复制粘贴
                </div>
              </div>
              
              {/* Progress Bar */}
              {isUploading && (
                <div className="w-full animate-fade-in-up">
                  <div className="flex justify-between text-xs text-teal-600 mb-1 font-medium">
                    <span>{uploadStatus}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-teal-500 h-2 rounded-full transition-all duration-300 ease-out" 
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            <div
              ref={contentEditableRef}
              contentEditable
              className="prose prose-lg prose-teal max-w-none min-h-[500px] outline-none text-slate-600 leading-relaxed empty:before:content-['在此开始写作，或导入Word文档...'] empty:before:text-slate-300 selection:bg-teal-100 selection:text-teal-800"
              onInput={(e) => setContent(e.currentTarget.innerHTML)}
            />
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Settings Card */}
          <div className="bg-white rounded-3xl shadow-lg p-6 border border-slate-100 hardware-accel">
             <h3 className="text-slate-800 font-bold mb-4 flex items-center">
              <Sparkles className="w-4 h-4 mr-2 text-teal-500" />
              文章设置
            </h3>
            
            {/* Hot Toggle */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
               <div className="flex items-center">
                  <div className={`p-2 rounded-full mr-3 ${isHot ? 'bg-red-100 text-red-500' : 'bg-slate-200 text-slate-400'}`}>
                    <Flame className="w-5 h-5" fill={isHot ? "currentColor" : "none"} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-700">热门推荐</div>
                    <div className="text-xs text-slate-400">在首页显示火焰标识</div>
                  </div>
               </div>
               <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={isHot} onChange={() => setIsHot(!isHot)} />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                </label>
            </div>
          </div>

          {/* Cover Image Card */}
          <div className="bg-white rounded-3xl shadow-lg p-6 border border-slate-100 hardware-accel">
            <h3 className="text-slate-800 font-bold mb-4 flex items-center">
              <ImageIcon className="w-4 h-4 mr-2 text-teal-500" />
              封面图片
            </h3>
            <div className="group relative w-full aspect-video bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center overflow-hidden transition-all hover:border-teal-400">
              {coverImage ? (
                <>
                  <img src={coverImage} alt="Cover" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                     <button 
                      onClick={() => setCoverImage(undefined)}
                      className="p-2 bg-white/20 backdrop-blur text-white rounded-full hover:bg-red-500 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </>
              ) : (
                <label className="cursor-pointer flex flex-col items-center p-8 w-full h-full justify-center">
                  <Upload className="w-8 h-8 text-slate-300 mb-2 group-hover:text-teal-500 group-hover:scale-110 transition-all" />
                  <span className="text-slate-400 text-sm group-hover:text-teal-600">上传封面</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
              )}
            </div>
          </div>

          {/* Tags Card */}
          <div className="bg-white rounded-3xl shadow-lg p-6 border border-slate-100 hardware-accel">
            <h3 className="text-slate-800 font-bold mb-4 flex items-center">
              <Type className="w-4 h-4 mr-2 text-teal-500" />
              文章标签
            </h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {tags.map((tag) => (
                <span key={tag} className="px-3 py-1 bg-teal-50 text-teal-700 rounded-lg text-sm font-medium flex items-center group">
                  #{tag}
                  <button 
                    onClick={() => setTags(tags.filter(t => t !== tag))}
                    className="ml-2 text-teal-300 hover:text-teal-800"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="relative">
              <input 
                type="text" 
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTag()}
                placeholder="输入标签后回车..."
                className="w-full pl-4 pr-12 py-3 bg-slate-50 rounded-xl outline-none focus:ring-2 focus:ring-teal-100 focus:bg-white transition-all text-sm"
              />
              <button 
                onClick={addTag}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Editor;