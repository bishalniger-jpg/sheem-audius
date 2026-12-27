// Cloudflare Workers entry point.
import audius from './addon.js';

export default { fetch: (request) => audius.fetch(request) };
