/**
 * Public Spotify app configuration.
 *
 * Only the Client ID belongs in a browser bundle. The Client Secret must never
 * be shipped to a static site — the PKCE flow used in `spotifyAuth.ts` does not
 * need it. Override the Client ID at build time with `VITE_SPOTIFY_CLIENT_ID`
 * if you create a different Spotify app.
 */

type SpotifyEnv = {
  VITE_SPOTIFY_CLIENT_ID?: string;
  BASE_URL?: string;
};

const env = (import.meta as ImportMeta & { env?: SpotifyEnv }).env;

export const SPOTIFY_CLIENT_ID =
  env?.VITE_SPOTIFY_CLIENT_ID?.trim() || 'c194473c484a4d088d7a536ff4e084ca';

/** Private playlists need these scopes; album covers need none. */
export const SPOTIFY_SCOPES = ['playlist-read-private', 'playlist-read-collaborative'];

/**
 * Must exactly match a Redirect URI registered in the Spotify Developer
 * Dashboard. Production: https://flexy32.github.io/hugomusic/
 */
export function getSpotifyRedirectUri(): string {
  return new URL(env?.BASE_URL ?? '/', window.location.origin).toString();
}
