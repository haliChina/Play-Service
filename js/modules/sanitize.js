// ============================================
// 输出安全工具 — HTML 转义与 URL 协议白名单
// 一会去哪儿 · Sanitize
// ============================================

/**
 * HTML 实体转义：防 innerHTML 注入
 * @param {*} str - 任意值（null/undefined 返回空串）
 * @returns {string}
 */
export function escapeHtml(str) {
  if (str == null) return '';
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/**
 * URL 协议白名单：仅放行 http/https，防 javascript: 等协议注入
 * @param {*} url - 候选 URL
 * @param {string} fallback - 不合法时的回退值（默认 '#'）
 * @returns {string}
 */
export function safeHttpUrl(url, fallback = '#') {
  return (url && /^https?:\/\//i.test(url)) ? url : fallback;
}
