import React, { useState } from 'react';
import { BlogData, SocialLink } from '../types';
import { generateId } from '../utils';
import { Settings, X, Trash2, Plus, Globe, Link as LinkIcon, Image as ImageIcon } from 'lucide-react';

interface SettingsModalProps {
  config: BlogData['config'];
  onClose: () => void;
  onSave: (newConfig: BlogData['config']) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ config, onClose, onSave }) => {
  const [blogName, setBlogName] = useState(config.blogName);
  const [description, setDescription] = useState(config.description);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(config.socialLinks || []);
  const [newLink, setNewLink] = useState<Partial<SocialLink>>({ name: '', url: '', iconUrl: '' });

  const handleAddLink = () => {
    if (newLink.name && newLink.url && newLink.iconUrl) {
      setSocialLinks([...socialLinks, { id: generateId(), name: newLink.name!, url: newLink.url!, iconUrl: newLink.iconUrl! }]);
      setNewLink({ name: '', url: '', iconUrl: '' });
    } else {
      alert("请填写完整的社交链接信息（名称、链接、图标地址）");
    }
  };

  const removeLink = (id: string) => {
    setSocialLinks(socialLinks.filter(l => l.id !== id));
  };

  const handleSave = () => {
    onSave({
      blogName,
      description,
      socialLinks
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in-up p-4">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h2 className="text-2xl font-bold text-slate-800 flex items-center">
            <Settings className="w-6 h-6 mr-2 text-teal-600" />
            站点设置
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto space-y-8">
          {/* Basic Info */}
          <section>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">基本信息</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">博客名称</label>
                <input 
                  type="text" 
                  value={blogName} 
                  onChange={e => setBlogName(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">博客简介</label>
                <textarea 
                  value={description} 
                  onChange={e => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none transition-all resize-none"
                />
              </div>
            </div>
          </section>

          {/* Social Links */}
          <section>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">社交账号 & 底部链接</h3>
            <div className="space-y-3 mb-6">
              {socialLinks.map(link => (
                <div key={link.id} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 group">
                  <img src={link.iconUrl} alt={link.name} loading="lazy" className="w-8 h-8 rounded-lg object-contain bg-white p-1 border border-slate-200" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-700 text-sm">{link.name}</div>
                    <div className="text-xs text-slate-400 truncate">{link.url}</div>
                  </div>
                  <button onClick={() => removeLink(link.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {socialLinks.length === 0 && (
                <div className="text-center py-4 text-slate-400 text-sm bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  暂无社交链接
                </div>
              )}
            </div>
            
            <div className="bg-teal-50/50 p-4 rounded-xl border border-teal-100">
              <h4 className="text-xs font-bold text-teal-600 mb-3 flex items-center">
                <Plus className="w-3 h-3 mr-1" /> 添加新链接
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                 <div className="relative">
                    <Globe className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input 
                      placeholder="名称 (如: Github)" 
                      value={newLink.name}
                      onChange={e => setNewLink({...newLink, name: e.target.value})}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:border-teal-500 outline-none"
                    />
                 </div>
                 <div className="relative">
                    <LinkIcon className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input 
                      placeholder="跳转链接 (URL)" 
                      value={newLink.url}
                      onChange={e => setNewLink({...newLink, url: e.target.value})}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:border-teal-500 outline-none"
                    />
                 </div>
                 <div className="relative md:col-span-2">
                    <ImageIcon className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input 
                      placeholder="图标图片地址 (URL, 推荐 SVG 或 PNG)" 
                      value={newLink.iconUrl}
                      onChange={e => setNewLink({...newLink, iconUrl: e.target.value})}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:border-teal-500 outline-none"
                    />
                 </div>
              </div>
              <button 
                onClick={handleAddLink}
                className="w-full py-2 bg-teal-500 text-white rounded-lg text-sm font-bold hover:bg-teal-600 transition-colors shadow-sm"
              >
                添加链接
              </button>
            </div>
          </section>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 rounded-xl text-slate-500 hover:bg-slate-200 font-medium transition-colors">取消</button>
          <button onClick={handleSave} className="px-6 py-2 rounded-xl bg-teal-500 text-white font-bold hover:bg-teal-600 shadow-lg shadow-teal-500/20 transition-all">保存更改</button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;