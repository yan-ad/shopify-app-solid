/** The server entrypoint intentionally supports Bun only. Browser UI stays portable. */
export function assertBunRuntime(runtime: {versions?: {bun?: string}} | undefined): void {
  if (!runtime?.versions?.bun) {
    throw new Error('@yan-ad/solid-shopify server requires Bun >=1.4.5. Start your application with bun, not node.');
  }
  const [major = 0, minor = 0, patch = 0] = runtime.versions.bun.split('.').map(Number);
  if (!(major > 1 || (major === 1 && (minor > 4 || (minor === 4 && patch >= 5))))) {
    throw new Error('@yan-ad/solid-shopify server requires Bun >=1.4.5. Upgrade your Bun runtime.');
  }
}
