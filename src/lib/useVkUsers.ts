import { useState, useEffect, useRef } from 'react';
import { fetchVkUsers, parseVkIdFromAuthorKey, type VkUserInfo } from './vkUsers';
import type { Trip } from './supabase';

export function useVkUsers(trips: Trip[]): Map<string, VkUserInfo> {
  const [userMap, setUserMap] = useState<Map<string, VkUserInfo>>(new Map());
  const fetched = useRef(new Set<string>());

  useEffect(() => {
    const vkIds = trips
      .map((t) => parseVkIdFromAuthorKey(t.author_vk_id))
      .filter((id): id is string => id !== null && !fetched.current.has(id));

    if (vkIds.length === 0) return;

    vkIds.forEach((id) => fetched.current.add(id));

    fetchVkUsers(vkIds).then((result) => {
      if (result.size > 0) {
        setUserMap((prev) => {
          const next = new Map(prev);
          result.forEach((v, k) => next.set(k, v));
          return next;
        });
      }
    });
  }, [trips]);

  return userMap;
}
