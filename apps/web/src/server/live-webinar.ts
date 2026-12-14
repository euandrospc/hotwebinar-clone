import { prisma } from "db";

function loadLiveWebinar(slug: string) {
  return prisma.webinar.findUnique({
    where: { slug },
    include: {
      video: true,
      chatMessages: { orderBy: { showAtSec: "asc" } },
      saleNotifications: { orderBy: { showAtSec: "asc" } }
    }
  });
}

// Every viewer of a live gets the same webinar, chat script and sales; share one load per 10s per process
// instead of one per entry. Edits made in the dashboard reach new viewers within 10s.
const cache = new Map<string, { at: number; value: ReturnType<typeof loadLiveWebinar> }>();

export function getLiveWebinar(slug: string) {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < 10_000) return hit.value;
  const value = loadLiveWebinar(slug);
  value.catch(() => cache.delete(slug));
  cache.set(slug, { at: Date.now(), value });
  return value;
}

export function clearLiveWebinarCache() {
  cache.clear();
}
