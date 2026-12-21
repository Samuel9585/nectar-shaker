const STORAGE_KEY = 'nectar-shaker-invite';

export function inviteListUrl() {
  return `${import.meta.env.BASE_URL}invite-codes.json`;
}

export function normalizeCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]/g, '');
}

export function codesFromPayload(data) {
  const list = Array.isArray(data) ? data : data?.codes;
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map((item) => normalizeCode(typeof item === 'string' ? item : item?.code)).filter(Boolean))];
}

export async function loadInviteCodes(url = inviteListUrl()) {
  const join = url.includes('?') ? '&' : '?';
  const response = await fetch(`${url}${join}t=${Date.now()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('邀请码列表读取失败');
  const codes = codesFromPayload(await response.json());
  if (!codes.length) throw new Error('邀请码列表为空');
  return codes;
}

export function readSavedCode() {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCode(code) {
  try {
    localStorage.setItem(STORAGE_KEY, normalizeCode(code));
  } catch {
    // 隐私模式写不进去时，本次打开仍然可以进入。
  }
}

export function codeAllowed(input, codes) {
  const code = normalizeCode(input);
  return Boolean(code) && codes.includes(code);
}
