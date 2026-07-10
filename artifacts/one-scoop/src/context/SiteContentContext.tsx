import { useState, useEffect, createContext, useContext, ReactNode } from "react";

interface SiteContent {
  [key: string]: string;
}

const SiteContentContext = createContext<SiteContent>({});

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>({});

  useEffect(() => {
    fetch("/api/site-content")
      .then((r) => r.json())
      .then((d) => {
        if (d.content && Array.isArray(d.content)) {
          const map: SiteContent = {};
          d.content.forEach((item: { key: string; value: string }) => {
            if (item.value) map[item.key] = item.value;
          });
          setContent(map);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <SiteContentContext.Provider value={content}>
      {children}
    </SiteContentContext.Provider>
  );
}

/**
 * Returns the editable site content value for the given key.
 * Falls back to `fallback` if not set in admin.
 */
export function useSiteContent(key: string, fallback: string): string {
  const content = useContext(SiteContentContext);
  return content[key] || fallback;
}
