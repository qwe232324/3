export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export const formatDate = (timestamp: number): string => {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(new Date(timestamp));
};

export const downloadJson = (data: any, filename: string) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const readJsonFile = (file: File): Promise<any> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        try {
          const json = JSON.parse(result);
          resolve(json);
        } catch (err) {
          reject(err);
        }
      } else {
        reject(new Error("Failed to read file"));
      }
    };
    reader.onerror = reject;
    reader.readAsText(file);
  });
};

export const convertDocxToHtml = async (arrayBuffer: ArrayBuffer): Promise<{ value: string; messages: any[] }> => {
  if (!window.mammoth) {
    throw new Error("Mammoth library not loaded");
  }
  
  // Custom Style Map to map Word styles to CSS to retain some colors and formatting
  // Mammoth ignores direct color formatting (RGB), but respects Styles. 
  // This map handles common style names users might define or standard headings.
  const options = {
    styleMap: [
      "p[style-name='Section Title'] => h2:fresh",
      "p[style-name='Subsection Title'] => h3:fresh",
      "r[style-name='Strong'] => strong",
      "r[style-name='Emphasis'] => em",
      
      // Color mappings (User must use Styles in Word, e.g., "Red Text")
      "r[style-name='Red Text'] => span[style='color:red']",
      "r[style-name='Blue Text'] => span[style='color:blue']",
      "r[style-name='Green Text'] => span[style='color:green']",
      "r[style-name='Orange Text'] => span[style='color:orange']",
      "r[style-name='Hyperlink'] => a",
      
      // Highlights
      "r[style-name='HighlightYellow'] => mark[style='background-color:yellow']",
      
      // Basic formatting
      "u => u",
      "strike => s",
      "sup => sup",
      "sub => sub"
    ],
    ignoreEmptyParagraphs: false // Keep spacing
  };

  return window.mammoth.convertToHtml({ arrayBuffer: arrayBuffer }, options);
};

export const autoLinkHtml = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      const urlRegex = /(https?:\/\/[^\s<]+)/g;
      
      if (urlRegex.test(text)) {
        const fragment = document.createDocumentFragment();
        let lastIndex = 0;
        
        text.replace(urlRegex, (match, url, offset) => {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, offset)));
          const a = document.createElement('a');
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = url;
          fragment.appendChild(a);
          lastIndex = offset + match.length;
          return match;
        });
        
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
        node.parentNode?.replaceChild(fragment, node);
      }
    } else if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName !== 'A') {
      Array.from(node.childNodes).forEach(walk);
    }
  };

  walk(div);
  return div.innerHTML;
};