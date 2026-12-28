export function parseInquiry(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const { name, email, subject = "", message, website } = input as Record<string, unknown>;
  if (website || typeof name !== "string" || typeof email !== "string" ||
      typeof subject !== "string" || typeof message !== "string" ||
      !name.trim() || !message.trim() || name.length > 100 || message.length > 4000 ||
      subject.length > 150 || email.length > 254 || /[\r\n]/.test(name + subject + email) ||
      !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email.trim())) return null;
  return { name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() };
}

// Per-instance burst control. Bound memory even if forwarded IPs constantly change.
export function createLimiter(limit: number, duration: number) {
  const buckets = new Map<string, { count: number; until: number }>();
  return (key: string, now = Date.now()) => {
    const bucket = buckets.get(key);
    if (bucket && bucket.until > now) return ++bucket.count <= limit;
    if (buckets.size >= 4096) {
      for (const [id, entry] of buckets) if (entry.until <= now) buckets.delete(id);
      if (buckets.size >= 4096) return false;
    }
    buckets.set(key, { count: 1, until: now + duration });
    return true;
  };
}
