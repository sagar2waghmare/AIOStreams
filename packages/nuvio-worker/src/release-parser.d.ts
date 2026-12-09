declare module "@aiostreams/release-parser" {
  export interface ParsedRelease {
    resolution?: string;
    quality?: string;
    codec?: string;
    audio?: string[];
    hdr?: string[];
    releaseTypes?: string[];
    languages?: string[];
    year?: string;
    seasons?: number[];
    episodes?: number[];
    size?: string;
    title?: string;
    [key: string]: unknown;
  }
  export function parseTorrentTitle(title: string): ParsedRelease;
}
