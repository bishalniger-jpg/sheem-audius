// Run with Node 20+: node server.js
import { serve } from './sheem-addon.js';
import audius from './addon.js';

serve(audius, Number(process.env.PORT) || 7070);
