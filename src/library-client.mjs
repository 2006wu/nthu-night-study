const libraryApi = 'https://libsms.lib.nthu.edu.tw/RWDAPI_New';

export async function requestLibrary(remote, name, params = {}, credentials = null) {
  const url = new URL(libraryApi + '/' + name);
  for (const [key, value] of Object.entries({...params, ...credentials, restype: 'json'})) {
    if (value !== null && value !== undefined) url.searchParams.set(key, String(value));
  }
  const response = await remote.request(url.href);
  let data;
  try {
    data = JSON.parse(await response.text());
  } catch {
    throw new Error('官方回傳非預期資料，請稍後再試');
  }
  const first = Array.isArray(data) ? data[0] : data;
  const code = String(first?.rescode);
  if (code === '3' || code === '4') {
    throw Object.assign(new Error('官方登入已過期，請重新登入'), {
      officialRejected: true,
      sessionExpired: true,
    });
  }
  if (code !== '1') {
    throw Object.assign(new Error(String(first?.resmsg || '官方查詢失敗')), { officialRejected: true });
  }
  return data;
}
