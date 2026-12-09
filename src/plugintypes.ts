export interface SearchAllResult {
  videos?: SearchVideoResult;
  playlists?: SearchPlaylistResult;
  channels?: SearchChannelResult;
}

export interface SearchRequest {
  query: string;
  pageInfo?: PageInfo;
  filterInfo?: FilterInfo;
}

export interface SearchResult {
  filterInfo?: FilterInfo;
  pageInfo?: PageInfo;
}

export interface PageInfo {
  totalResults?: number;
  resultsPerPage: number;
  offset: number;
  nextPage?: string;
  prevPage?: string;
}

export interface FilterInfo {
  filters: Filter[];
}

export interface Video {
  id?: string;
  title: string;
  apiId?: string;
  duration?: number;
  pluginId?: string;
  images?: ImageInfo[];
  sources?: VideoSource[];
  views?: number;
  likes?: number;
  dislikes?: number;
  description?: string;
  channelName?: string;
  channelApiId?: string;
  /** Avatar images for the channel, shown beside the title on video cards. */
  channelImages?: ImageInfo[];
  recommendedVideos?: Video[];
  uploadDate?: string;
  originalUrl?: string;
  /**
   * A stream in progress rather than a recording: it is opened through its
   * channel's live page, and `views` counts current viewers.
   */
  isLive?: boolean;
}

export interface VideoSource {
  source: string;
  type: string;
}

export interface PlaylistInfo {
  id?: string;
  images?: ImageInfo[];
  name?: string;
  isUserPlaylist?: boolean;
  apiId?: string;
  pluginId?: string;
  originalUrl?: string;
}

export interface Channel {
  id?: string;
  name: string;
  apiId?: string;
  images?: ImageInfo[];
  pluginId?: string;
  originalUrl?: string;
  isLive?: boolean;
}

export interface Playlist extends PlaylistInfo {
  videos: Video[];
}

export interface ImageInfo {
  url: string;
  height?: number;
  width?: number;
}

export interface NotificationMessage {
  message: string;
  type?: "default" | "success" | "error" | "warning" | "info";
}

export interface PluginInfo {
  id?: string;
  /**
   * Short, human readable name used in urls (`/s/youtube/videos/abc`). Assigned
   * locally at install time from the manifest, so it can differ from what the
   * manifest asked for when another plugin already took it, or when the user
   * renamed it.
   */
  alias?: string;
  name: string;
  script: string;
  version?: string;
  description?: string;
  optionsHtml?: string;
  playerHtml?: string;
  optionsSameOrigin?: boolean;
  manifestUrl?: string;
  homepage?: string;
  manifest?: Manifest;
}

export interface SearchVideoResult extends SearchResult {
  items: Video[];
}

export interface SearchPlaylistResult extends SearchResult {
  items: PlaylistInfo[];
}

export interface SearchChannelResult extends SearchResult {
  items: Channel[];
}

export interface GetVideoRequest {
  apiId: string;
}

export interface GetLiveVideoRequest {
  channelApiId: string;
}

export interface UserPlaylistRequest {
  pageInfo?: PageInfo;
}

export interface UserChannelRequest {
  pageInfo?: PageInfo;
}

export interface UserFeedRequest {
  pageInfo?: PageInfo;
}

export interface PlaylistVideoRequest {
  apiId?: string;
  isUserPlaylist: boolean;
  pageInfo?: PageInfo;
}

export interface PlaylistVideosResult extends SearchVideoResult {
  playlist?: PlaylistInfo;
}

export interface ChannelVideosRequest {
  apiId?: string;
  pageInfo?: PageInfo;
  /** One of the `tabs` a previous result returned; undefined for the default. */
  tab?: string;
}

export interface ChannelTab {
  id: string;
  name: string;
}

export interface VideoCommentsRequest {
  apiId?: string;
  pageInfo?: PageInfo;
}

export interface VideoCommentsResult {
  comments: VideoComment[];
  pageInfo?: PageInfo;
}

export interface CommentReplyRequest {
  commentApiId: string;
  videoApiId?: string;
  pageInfo?: PageInfo;
}

export interface VideoComment {
  apiId: string;
  videoCommentId?: string;
  content: string;
  images?: ImageInfo[];
  author: string;
  createdDate?: string;
  likes?: number;
  replyCount?: number;
  // Information passed to CommentReplyRequest.page.nextPage
  replyPage?: string;
}

export interface ChannelVideosResult extends SearchVideoResult {
  channel?: Channel;
  isLive?: boolean;
  /** The channel's tabs: videos, shorts, live, playlists, … */
  tabs?: ChannelTab[];
  /** The tab these results belong to. */
  tab?: string;
  /** Playlists on the tab, for tabs that list playlists rather than videos. */
  playlists?: PlaylistInfo[];
}

export interface ChannelSearchRequest {
  apiId?: string;
  query: string;
  pageInfo?: PageInfo;
}

export type FilterType = "radio" | "select" | "text";

export interface Filter {
  id: string;
  displayName: string;
  type: FilterType;
  value?: string;
  options?: FilterOption[];
}

export interface FilterOption {
  displayName: string;
  value: string;
}

export interface GetSearchSuggestionRequest {
  query: string;
}

export type ParseUrlType = "playlist" | "video";

export interface Manifest {
  name: string;
  script: string;
  id?: string;
  /** Requested url alias. Only a request: ids stay the stable identity. */
  alias?: string;
  version?: string;
  description?: string;
  options?: string | ManifestOptions;
  player?: string;
  updateUrl?: string;
  homepage?: string;
  authentication?: ManifestAuthentication;
  siteMatch?: string[];
  /**
   * Site urls that map to a page of their own, e.g. a channel or a video,
   * rather than the plugin's home. `path` is relative to `/s/<alias>` and
   * takes the pattern's named groups as `:name`.
   */
  redirects?: ManifestRedirect[];
}

export interface ManifestRedirect {
  pattern: string;
  path: string;
}

export interface ManifestAuthentication {
  loginUrl: string;
  cookiesToFind?: string[];
  loginButton?: string;
  headersToFind?: string[];
  domainHeadersToFind: Record<string, string[]>;
  completionUrl?: string;
}

export interface ManifestOptions {
  page: string;
  sameOrigin?: boolean;
}

export interface EnvironmentInfo {
  extensionVerion?: string;
}


export interface LoginRequest {
  apiKey: string;
  apiSecret: string;
  /** Name of the blank popup the host opened for the plugin's OAuth page. */
  popupName?: string;
}

export interface LoginResponse {
  /** Url the host navigates the popup to. */
  url?: string;
}

export interface LoginCallbackRequest {
  /** The full OAuth callback url, query string included. */
  url: string;
}

export interface SyncUploadRequest {
  docUrl: string;
  /** Base64-encoded automerge document. */
  data: string;
}

export interface SyncUploadResponse {
  success: boolean;
  error?: string;
}

export interface SyncDownloadRequest {
  docUrl: string;
}

export interface SyncDownloadResponse {
  /** Base64-encoded automerge document, or null when there is none yet. */
  data: string | null;
  error?: string;
}
