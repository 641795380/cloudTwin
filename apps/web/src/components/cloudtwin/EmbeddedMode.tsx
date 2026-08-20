'use client';
import { useEffect } from 'react';

/**
 * 嵌入模式检测：当页面运行在 iframe 内（如被 OpenAvatarChat 演练页内嵌），
 * 或 URL 带有 ?embedded=1 时，为 <html> 添加 embedded class，
 * CSS 据此去掉手机壳外框，让内容全屏填充宿主容器。
 */
export function EmbeddedMode() {
  useEffect(() => {
    let embedded = false;
    try {
      embedded = window.self !== window.top;
    } catch {
      embedded = true; // 跨域 iframe 访问 window.top 抛异常，说明必然在 iframe 内
    }
    if (!embedded && new URLSearchParams(window.location.search).get('embedded') === '1') {
      embedded = true;
    }
    if (embedded) document.documentElement.classList.add('embedded');
  }, []);
  return null;
}
