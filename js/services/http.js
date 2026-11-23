// ============================================
// 网络请求超时工具 — 所有外部请求的统一超时封装
// 一会去哪儿 · HTTP Utils
// ============================================

/**
 * 带超时的 fetch：超时后中止请求并抛出可读的错误
 * @param {string} url - 请求地址
 * @param {Object} options - fetch options
 * @param {number} timeoutMs - 超时毫秒数
 * @param {string} label - 错误信息中的可读标签
 * @returns {Promise<Response>}
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 8000, label = '请求') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new Error(`${label}超时（${Math.round(timeoutMs / 1000)}秒）：${url.slice(0, 80)}`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Promise 超时包装：到时仍未完成则 reject（不中断底层任务，仅放弃等待）
 * @param {Promise} promise - 被包装的任务
 * @param {number} timeoutMs - 超时毫秒数
 * @param {string} label - 错误信息中的可读标签
 */
export function withTimeout(promise, timeoutMs = 30000, label = '任务') {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label}超时（${Math.round(timeoutMs / 1000)}秒）`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
