import vkBridge from '@vkontakte/vk-bridge';

export type VkUserInfo = {
  id: number;
  first_name: string;
  last_name: string;
  photo_100: string;
};

const cache = new Map<string, VkUserInfo>();
let tokenCache: string | null = null;

function getVkAppId(): number {
  try {
    const params = new URLSearchParams(window.location.search);
    const id = parseInt(params.get('vk_app_id') ?? '0', 10);
    return id || 0;
  } catch {
    return 0;
  }
}

async function getToken(): Promise<string | null> {
  if (tokenCache) return tokenCache;
  const appId = getVkAppId();
  if (!appId) return null;
  try {
    const result = await vkBridge.send('VKWebAppGetAuthToken', { app_id: appId, scope: '' });
    if (result.access_token) {
      tokenCache = result.access_token;
      return tokenCache;
    }
  } catch {
    // Not in VK environment or user declined
  }
  return null;
}

export async function fetchVkUsers(vkIds: string[]): Promise<Map<string, VkUserInfo>> {
  const result = new Map<string, VkUserInfo>();
  const toFetch: string[] = [];

  for (const id of vkIds) {
    if (cache.has(id)) {
      result.set(id, cache.get(id)!);
    } else {
      toFetch.push(id);
    }
  }

  if (toFetch.length === 0) return result;

  const token = await getToken();
  if (!token) return result;

  try {
    const response = await vkBridge.send('VKWebAppCallAPIMethod', {
      method: 'users.get',
      request_id: `users_${Date.now()}`,
      params: {
        user_ids: toFetch.join(','),
        fields: 'photo_100',
        v: '5.131',
        access_token: token,
      },
    });

    const users = (response as { response?: VkUserInfo[] }).response;
    if (Array.isArray(users)) {
      for (const user of users) {
        const idStr = String(user.id);
        cache.set(idStr, user);
        result.set(idStr, user);
      }
    }
  } catch {
    // API call failed
  }

  return result;
}

export function parseVkIdFromAuthorKey(authorVkId: string | null | undefined): string | null {
  if (!authorVkId) return null;
  const match = /^vk:(\d+)$/.exec(authorVkId);
  return match ? match[1] : null;
}

export function getCachedVkUser(vkId: string): VkUserInfo | null {
  return cache.get(vkId) ?? null;
}
