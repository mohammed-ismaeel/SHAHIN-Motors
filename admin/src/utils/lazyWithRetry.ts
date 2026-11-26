import { ComponentType, lazy, LazyExoticComponent } from 'react';

/**
 * Wraps dynamic React component imports with automatic retry logic
 * and anti-infinite-loop page reload protection for chunk loading failures.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2,
  interval = 800,
): LazyExoticComponent<T> {
  return lazy(() =>
    new Promise<{ default: T }>((resolve, reject) => {
      const attempt = (remainingRetries: number) => {
        factory()
          .then((component) => {
            // Once successfully loaded, reset reload lock if present
            try {
              sessionStorage.removeItem('admin_chunk_reload_lock');
            } catch {
              // Ignore storage access errors in restricted iframe environments
            }
            resolve(component);
          })
          .catch((error: unknown) => {
            const errorMessage =
              error instanceof Error ? error.message : String(error);
            const isChunkError =
              (error instanceof Error && error.name === 'ChunkLoadError') ||
              /failed to fetch dynamically imported module/i.test(errorMessage) ||
              /loading chunk/i.test(errorMessage) ||
              /dynamically imported module/i.test(errorMessage);

            if (remainingRetries > 0) {
              setTimeout(() => {
                attempt(remainingRetries - 1);
              }, interval);
            } else if (isChunkError) {
              // Check if page was already reloaded in this session to prevent infinite loop
              try {
                const alreadyReloaded = sessionStorage.getItem('admin_chunk_reload_lock');
                if (!alreadyReloaded) {
                  sessionStorage.setItem('admin_chunk_reload_lock', 'true');
                  window.location.reload();
                  return;
                }
              } catch {
                // Ignore storage errors
              }
              reject(error);
            } else {
              reject(error);
            }
          });
      };

      attempt(retries);
    }),
  );
}
