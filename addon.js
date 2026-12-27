// Audius addon for Sheem: full-song playback and search.
import { addon, match, plain, Failed } from './sheem-addon.js';

const API = 'https://api.audius.co/v1';
const APP = 'sheem-audius';
const PREFIX = 'audius:';

async function audius(path, params = {}) {
	const url = new URL(API + path);
	for (const [key, value] of Object.entries({ ...params, app_name: APP })) url.searchParams.set(key, value);
	const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
	if (res.status === 400 || res.status === 404) return null;
	if (!res.ok) throw new Failed(502, `Audius answered ${res.status}`);
	return (await res.json()).data ?? null;
}

// Skip deleted, paid/gated and app-locked tracks: they would fail to play.
const playable = (t) => Boolean(t) && !t.is_delete && t.is_streamable !== false && t.access?.stream !== false && !t.allowed_api_keys?.length;

// Audius redirects this to the audio file each time, so the link never goes stale.
const toStream = ({ id }) => ({ url: `${API}/tracks/${encodeURIComponent(id)}/stream?app_name=${APP}`, format: 'mp3' });

// Some artists upload as "Artist - Title". Drop the artist part only if it is the uploader.
const withoutArtist = (title, names) => {
	const [head, ...rest] = (title ?? '').split(/\s+[-–—]\s+/);
	return rest.length && names.some((n) => plain(n) === plain(head)) ? rest.join(' - ') : title;
};

// A song only matches if the uploader (or a listed collaborator) has the artist's name.
const candidate = (t) => {
	const names = [t.user, ...(t.collaborators ?? [])].flatMap((u) => [u?.name, u?.handle]).filter(Boolean);
	return {
		id: t.id,
		title: withoutArtist(t.title, names),
		artists: names,
		duration: t.duration,
		// Uploaders type the ISRC themselves, so only trust it from verified accounts.
		isrc: t.user?.is_verified ? t.isrc : undefined
	};
};

const toTrack = (t) => ({
	id: PREFIX + t.id,
	title: t.title,
	artists: [{ name: t.user?.name ?? 'Unknown artist' }],
	duration: t.duration ?? 0,
	cover: t.artwork?.['480x480'] || undefined,
	year: t.release_date ? new Date(t.release_date).getUTCFullYear() : undefined
});

export default addon({
	manifest: {
		id: 'co.sheem.audius',
		name: 'Audius',
		version: '1.0.0',
		description: 'Full songs from artists on Audius',
		resources: ['stream', 'search']
	},

	async stream(want) {
		// A song picked from this addon's own search results.
		if (want.id?.startsWith(PREFIX)) {
			const track = await audius(`/tracks/${encodeURIComponent(want.id.slice(PREFIX.length))}`);
			return playable(track) ? [toStream(track)] : [];
		}

		if (!want.title || !want.artists.length) return [];
		const title = want.title.replace(/\s*[([][^)\]]*[)\]]/g, '').trim() || want.title;
		for (const query of [`${title} ${want.artists[0]}`, title]) {
			const found = (await audius('/tracks/search', { query, limit: 25 })) ?? [];
			const hit = match(want, found.filter(playable).map(candidate));
			if (hit) return [toStream(hit)];
		}
		return [];
	},

	async search(q) {
		if (!q.trim()) return { tracks: [] };
		const found = (await audius('/tracks/search', { query: q, limit: 30 })) ?? [];
		return { tracks: found.filter(playable).map(toTrack) };
	}
});
