export interface BlogPost {
  id: string;
  title: string;
  content: string; // HTML content
  excerpt: string;
  createdAt: number;
  updatedAt: number;
  tags: string[];
  coverImage?: string; // Base64 string
  isHot?: boolean; // Hot/Recommended flag
}

export interface SocialLink {
  id: string;
  name: string;
  url: string;
  iconUrl: string; // Custom image URL for the icon
}

export interface BlogData {
  config: {
    blogName: string;
    description: string;
    socialLinks?: SocialLink[];
  };
  posts: BlogPost[];
  lastUpdated?: number; // Timestamp for sync versioning
}

export enum ViewMode {
  HOME = 'HOME',
  POST = 'POST',
  EDITOR = 'EDITOR',
  EDITOR_NEW = 'EDITOR_NEW',
  MANAGE = 'MANAGE'
}

// Declaration for the global mammoth library loaded via CDN
declare global {
  interface Window {
    mammoth: any;
  }
}