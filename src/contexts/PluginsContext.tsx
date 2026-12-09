import { App, URLOpenListenerEvent } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { nativeNetworkRequest } from "../lib/native-http";
import { nanoid } from "@reduxjs/toolkit";
import { PluginFrame, PluginInterface } from "plugin-frame";
import { useQueryClient } from "@tanstack/react-query";
import React from "react";
import semverGt from "semver/functions/gt";
import semverValid from "semver/functions/parse";
import { toast } from "sonner";
import ConfirmPluginDialog from "../components/ConfirmPluginDialog";
import ConfirmUpdatePluginDialog from "../components/ConfirmUpdatePluginDialog";
import { db } from "../database";
import { defaultPlugins } from "../default-plugins";
import { useExtension } from "../hooks/useExtension";
import { usePluginMigration } from "../hooks/usePluginMigration";
import {
  AliasError,
  aliasFromName,
  assignAlias,
  setPluginAliases,
  validateAlias,
} from "../lib/plugin-alias";
import {
  deletePlugin as deletePluginStorage,
  loadAllPlugins,
  savePlugin,
} from "../storage/pluginStorage";
import i18n from "../i18n";
import {
  ChannelSearchRequest,
  ChannelVideosRequest,
  ChannelVideosResult,
  CommentReplyRequest,
  EnvironmentInfo,
  GetLiveVideoRequest,
  GetSearchSuggestionRequest,
  GetVideoRequest,
  LoginCallbackRequest,
  LoginRequest,
  LoginResponse,
  Manifest,
  NotificationMessage,
  ParseUrlType,
  Playlist,
  PlaylistInfo,
  PlaylistVideoRequest,
  PlaylistVideosResult,
  PluginInfo,
  SearchAllResult,
  SearchChannelResult,
  SearchPlaylistResult,
  SearchRequest,
  SearchVideoResult,
  SyncDownloadRequest,
  SyncDownloadResponse,
  SyncUploadRequest,
  SyncUploadResponse,
  UserChannelRequest,
  UserFeedRequest,
  UserPlaylistRequest,
  Video,
  VideoCommentsRequest,
  VideoCommentsResult,
} from "../plugintypes";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import * as library from "../sync/library";
import { resolvePendingLogin } from "../lib/pending-logins";
import { setPluginsPreInstalled } from "../store/reducers/settingsReducer";
import { NetworkRequest, SiteRedirectRule } from "../types";
import { filterValidRedirects } from "../redirect-validation";
import { mapAsync } from "@infogata/utils";
import {
  isCorsDisabled,
  getFileText,
  getFileTypeFromPluginUrl,
  getPlugin,
  getPluginUrl,
  hasExtension,
  isAuthorizedDomain,
  hasAuthentication,
} from "../utils";
import { useTheme, Theme } from "@infogata/shadcn-vite-theme-provider";

export interface PluginMethodInterface {
  onSearchAll(request: SearchRequest): Promise<SearchAllResult>;
  onSearchVideos(request: SearchRequest): Promise<SearchVideoResult>;
  onSearchPlaylists(request: SearchRequest): Promise<SearchPlaylistResult>;
  onGetVideo(request: GetVideoRequest): Promise<Video>;
  onGetLiveVideo(request: GetLiveVideoRequest): Promise<Video | undefined>;
  onGetUserPlaylists(
    request: UserPlaylistRequest
  ): Promise<SearchPlaylistResult>;
  onGetUserChannels(request: UserChannelRequest): Promise<SearchChannelResult>;
  onGetUserFeed(request: UserFeedRequest): Promise<SearchVideoResult>;
  onGetPlaylistVideos(
    request: PlaylistVideoRequest
  ): Promise<PlaylistVideosResult>;
  onSearchChannels(request: SearchRequest): Promise<SearchChannelResult>;
  onGetChannelVideos(
    request: ChannelVideosRequest
  ): Promise<ChannelVideosResult>;
  onSearchChannelVideos(
    request: ChannelSearchRequest
  ): Promise<SearchVideoResult>;
  onUiMessage(message: any): Promise<void>;
  onUsePlayer(): Promise<boolean>;
  onGetVideoComments(
    request: VideoCommentsRequest
  ): Promise<VideoCommentsResult>;
  onGetCommentReplies(
    request: CommentReplyRequest
  ): Promise<VideoCommentsResult>;
  onGetTopItems(): Promise<SearchAllResult>;
  onCanParseUrl(url: string, type: ParseUrlType): Promise<boolean>;
  onLookupPlaylistUrl(url: string): Promise<Playlist>;
  onLookupVideoUrls(urls: string[]): Promise<Video[]>;
  onGetSearchSuggestions(
    request: GetSearchSuggestionRequest
  ): Promise<string[]>;
  onPostLogin(): Promise<void>;
  onPostLogout(): Promise<void>;
  onChangeTheme(theme: Theme): Promise<void>;
  onLogin(request: LoginRequest): Promise<LoginResponse | void>;
  onLoginCallback(request: LoginCallbackRequest): Promise<void>;
  onLogout(): Promise<void>;
  onIsLoggedIn(): Promise<boolean>;
  onSyncUpload(request: SyncUploadRequest): Promise<SyncUploadResponse>;
  onSyncDownload(request: SyncDownloadRequest): Promise<SyncDownloadResponse>;
}

export interface PluginMessage {
  pluginId?: string;
  message: any;
}

// eslint-disable-next-line react-refresh/only-export-components
export class PluginFrameContainer extends PluginFrame<PluginMethodInterface> {
  name?: string;
  id?: string;
  alias?: string;
  hasOptions?: boolean;
  fileList?: FileList;
  optionsSameOrigin?: boolean;
  version?: string;
  manifestUrl?: string;
  hasPlayer?: boolean;
}

export interface PluginContextInterface {
  addPlugin: (plugin: PluginInfo, pluginFiles?: FileList) => Promise<void>;
  updatePlugin: (
    plugin: PluginInfo,
    id: string,
    pluginFiles?: FileList
  ) => Promise<void>;
  deletePlugin: (plugin: PluginFrameContainer) => Promise<void>;
  setPluginAlias: (
    pluginId: string,
    alias: string
  ) => Promise<AliasError | null>;
  plugins: PluginFrameContainer[];
  /**
   * Calls `listener` with every message a plugin posts to its UI, and returns
   * the unsubscribe function.
   */
  subscribeToPluginMessages: (
    listener: (message: PluginMessage) => void
  ) => () => void;
  pluginsLoaded: boolean;
  pluginsFailed: boolean;
  preinstallComplete: boolean;
  reloadPlugins: () => Promise<void>;
}

const PluginsContext = React.createContext<PluginContextInterface>(undefined!);

interface ApplicationPluginInterface extends PluginInterface {
  networkRequest(input: string, init?: RequestInit): Promise<NetworkRequest>;
  postUiMessage(message: any): Promise<void>;
  getPluginId(): Promise<string>;
  createNotification(notification: NotificationMessage): Promise<void>;
  endVideo(): Promise<void>;
  getCorsProxy(): Promise<string | undefined>;
  installPlugins(plugins: PluginInfo[]): Promise<void>;
  getPlugins(): Promise<PluginInfo[]>;
  getPlaylists(): Promise<Playlist[]>;
  getPlaylistsInfo(): Promise<PlaylistInfo[]>;
  addPlaylists(playlists: Playlist[]): Promise<void>;
  addVideosToPlaylist(playlistId: string, videos: Video[]): Promise<void>;
  isLoggedIn(): Promise<boolean>;
  getAuthHeaders(host: string): Promise<Record<string, string>>;
  getTheme(): Promise<Theme>;
  getEnvironmentInfo(): Promise<EnvironmentInfo>;
  isNetworkRequestCorsDisabled(): Promise<boolean>;
}

export const PluginsProvider: React.FC<React.PropsWithChildren> = (props) => {
  const [pluginsLoaded, setPluginsLoaded] = React.useState(false);
  const hasUpdated = React.useRef(false);

  const [pluginFrames, setPluginFrames] = React.useState<
    PluginFrameContainer[]
  >([]);

  // Replacing a plugin's frame (an update) destroys the old one, and a request
  // still waiting on it never settles: a page that loaded while the plugin
  // auto-updated would wait forever. So whenever a plugin's frame changes, its
  // queries still in flight are cancelled and fetched again from the new frame.
  // Settled ones are left alone: their data is fine, and refetching could be
  // costly (a whole publication, in ReaderGata).
  //
  // Cancelling first matters: refetching alone doesn't restart a query that is
  // still on its first fetch, it keeps waiting on the same promise. And this
  // runs as an effect, after the pages have re-rendered, so the queries'
  // functions already reach the new frame. A query belongs to a plugin when
  // its key holds the plugin's id. The same code is in AudioGata and
  // ReaderGata; keep them in step.
  const queryClient = useQueryClient();
  const previousFrames = React.useRef(new Map<string, PluginFrameContainer>());
  React.useEffect(() => {
    const previous = previousFrames.current;
    const replaced = pluginFrames
      .filter((p) => p.id && previous.has(p.id) && previous.get(p.id) !== p)
      .map((p) => p.id);
    previousFrames.current = new Map(
      pluginFrames.filter((p) => p.id).map((p) => [p.id as string, p])
    );
    if (replaced.length === 0) return;

    const stranded = queryClient
      .getQueryCache()
      .findAll({
        predicate: (query) =>
          query.state.fetchStatus === "fetching" &&
          query.queryKey.some((part) => replaced.includes(part as string)),
      });
    if (stranded.length === 0) return;

    Promise.all(stranded.map((query) => query.cancel({ revert: true }))).then(
      () =>
        queryClient.invalidateQueries({
          predicate: (query) => stranded.includes(query),
        })
    );
  }, [pluginFrames, queryClient]);
  // Not state: a plugin's UI messages can arrive several in one tick (a
  // player's proxied responses), and React would batch the updates and render
  // only the last, so the earlier ones were never delivered.
  const pluginMessageListeners = React.useRef(
    new Set<(message: PluginMessage) => void>()
  );
  const subscribeToPluginMessages = React.useCallback(
    (listener: (message: PluginMessage) => void) => {
      pluginMessageListeners.current.add(listener);
      return () => {
        pluginMessageListeners.current.delete(listener);
      };
    },
    []
  );
  const [pluginsFailed, setPluginsFailed] = React.useState(false);
  const dispatch = useAppDispatch();
  const { extensionDetected } = useExtension();

  const pluginsPreinstalled = useAppSelector(
    (state) => state.settings.pluginsPreinstalled
  );
  const [preinstallComplete, setPreinstallComplete] =
    React.useState(pluginsPreinstalled);

  // Store variables being used by plugin methods in refs
  // in order to not get stale state
  const corsProxyUrl = useAppSelector((state) => state.settings.corsProxyUrl);
  const corsProxyUrlRef = React.useRef(corsProxyUrl);
  corsProxyUrlRef.current = corsProxyUrl;
  const currentVideo = useAppSelector((state) => state.queue.currentVideo);
  const currentVideoRef = React.useRef(currentVideo);
  currentVideoRef.current = currentVideo;
  const disableAutoUpdatePlugins = useAppSelector(
    (state) => state.settings.disableAutoUpdatePlugins
  );
  const theme = useTheme();
  const themeRef = React.useRef(theme.theme);
  themeRef.current = theme.theme;

  const [pendingPlugins, setPendingPlugins] = React.useState<
    PluginInfo[] | null
  >(null);
  const [pendingUpdatePlugin, setPendingUpdatePlugin] =
    React.useState<PluginInfo | null>(null);

  const { migrationComplete } = usePluginMigration();

  const loadPlugin = React.useCallback(
    async (plugin: PluginInfo, pluginFiles?: FileList) => {
      const api: ApplicationPluginInterface = {
        networkRequest: async (input: string, init?: RequestInit) => {
          const pluginAuth = plugin?.id
            ? await db.pluginAuths.get(plugin.id)
            : undefined;
          const newInit = init ?? {};

          if (
            !plugin?.manifest?.authentication ||
            !isAuthorizedDomain(
              input,
              plugin.manifest.authentication.loginUrl,
              plugin.manifest.authentication.domainHeadersToFind
            )
          ) {
            newInit.credentials = "omit";
          }

          if (pluginAuth) {
            if (Object.keys(pluginAuth.headers).length > 0) {
              const headers = new Headers(newInit.headers);
              for (const prop in pluginAuth.headers) {
                headers.set(prop, pluginAuth.headers[prop]);
              }
              newInit.headers = Object.fromEntries(headers.entries());
            } else if (Object.keys(pluginAuth.domainHeaders ?? {}).length > 0) {
              const url = new URL(input);
              const domainHeaderKey = Object.keys(
                pluginAuth.domainHeaders!
              ).find((dh) => url.host.endsWith(dh));
              if (domainHeaderKey) {
                const headers = new Headers(newInit.headers);
                for (const prop in pluginAuth.domainHeaders?.[
                  domainHeaderKey
                ]) {
                  headers.set(
                    prop,
                      pluginAuth.domainHeaders![domainHeaderKey][prop]
                  );
                }
                newInit.headers = Object.fromEntries(headers.entries());
              }
            }
          }

          if (hasExtension() && window.InfoGata?.networkRequest) {
            return await window.InfoGata.networkRequest(input, newInit, {
              auth: plugin.manifest?.authentication,
              // Lets the extension send the real cookie jar for the plugin's
              // own site, so a signed-in session behaves like a browser tab.
              siteMatchPatterns: plugin.manifest?.siteMatch,
            });
          }
          if (Capacitor.isNativePlatform()) {
            const result = await nativeNetworkRequest(input, newInit);
            if (result) return result;
          }

          const response = await fetch(input, newInit);

          const body = await response.blob();

          const responseHeaders = Object.fromEntries(
            response.headers.entries()
          );

          const result = {
            body: body,
            headers: responseHeaders,
            status: response.status,
            statusText: response.statusText,
            url: response.url,
          };
          return result;
        },
        isNetworkRequestCorsDisabled: async () => {
          return isCorsDisabled();
        },
        postUiMessage: async (message: any) => {
          const pluginMessage = { pluginId: plugin.id, message };
          pluginMessageListeners.current.forEach((listener) =>
            listener(pluginMessage)
          );
        },
        getPluginId: async () => {
          return plugin.id || "";
        },
        createNotification: async (notification: NotificationMessage) => {
          let toaster = toast.message;
          switch (notification.type) {
            case "error":
              toaster = toast.error;
              break;
            case "success":
              toaster = toast.success;
              break;
            case "info":
              toaster = toast.info;
              break;
            case "warning":
              toaster = toast.warning;
              break;
          }
          toaster(notification.message);
        },
        getCorsProxy: async () => {
          return corsProxyUrlRef.current;
        },
        getPlugins: async () => {
          const plugs = await loadAllPlugins();
          return plugs;
        },
        installPlugins: async (plugins: PluginInfo[]) => {
          setPendingPlugins(plugins);
        },
        endVideo: async () => {
          const video = currentVideoRef.current;
          if (video?.pluginId === plugin.id) {
            const event = new CustomEvent("nextVideo");
            document.dispatchEvent(event);
          }
        },
        getPlaylists: async () => {
          return await library.getPlaylists();
        },
        getPlaylistsInfo: async () => {
          return await library.getPlaylistsInfo();
        },
        addPlaylists: async (playlists: Playlist[]) => {
          await library.addPlaylists(playlists);
        },
        addVideosToPlaylist: async (playlistId: string, videos: Video[]) => {
          videos.forEach((t) => {
            if (!t.pluginId) {
              t.pluginId = plugin.id;
            }
          });
          await library.addPlaylistVideos({ id: playlistId }, videos);
        },
        getLocale: async () => {
          return i18n.language;
        },
        isLoggedIn: async () => {
          if (await hasAuthentication() &&plugin.manifest?.authentication && plugin.id) {
            const pluginAuth = await db.pluginAuths.get(plugin.id);
            return !!pluginAuth;
          }
          return false;
        },
        getAuthHeaders: async (host: string) => {
          const auth = plugin.manifest?.authentication;
          if (!(await hasAuthentication()) || !auth || !plugin.id) return {};

          // Only hand back headers for a domain this plugin declared itself, so
          // a plugin can't fish for credentials it never asked the user for.
          // Declared keys are suffixes (".youtube.com"), matched the same way
          // isAuthorizedDomain matches them.
          const declared = Object.keys(auth.domainHeadersToFind ?? {});
          const key = declared.find((d) => host.endsWith(d));
          if (!key) return {};

          const pluginAuth = await db.pluginAuths.get(plugin.id);
          return pluginAuth?.domainHeaders?.[key] ?? {};
        },
        getTheme: async () => {
          return themeRef.current;
        },
        getEnvironmentInfo: async () => {
          const info: EnvironmentInfo = {};
          if (hasExtension() && window.InfoGata?.getVersion) {
            info.extensionVerion = await window.InfoGata.getVersion();
          }

          return info;
        },
      };

      const srcUrl = getPluginUrl(plugin.id || "", "/pluginframe.html");

      const completeMethods: {
        [key in keyof PluginMethodInterface]?: (
          arg: any
        ) =>
          | ReturnType<PluginMethodInterface[key]>
          | Awaited<ReturnType<PluginMethodInterface[key]>>;
      } = {
        onSearchAll: (result: SearchAllResult) => {
          result.videos?.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          result.channels?.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          result.playlists?.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          return result;
        },
        onGetTopItems: (result: SearchAllResult) => {
          result.videos?.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          result.channels?.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          result.playlists?.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          return result;
        },
        onGetUserFeed: (result: SearchVideoResult) => {
          result.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          return result;
        },
        onSearchVideos: (result: SearchVideoResult) => {
          result.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          return result;
        },
        onSearchPlaylists: (result: SearchPlaylistResult) => {
          result.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          return result;
        },
        onSearchChannels: (result: SearchChannelResult) => {
          result.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          return result;
        },
        onGetVideo: (video: Video) => {
          video.pluginId = plugin.id;
          video.id = nanoid();
          video.recommendedVideos?.forEach((i) => {
            i.id = nanoid();
            i.pluginId = plugin.id;
          });
          return video;
        },
        onGetLiveVideo: (video: Video) => {
          video.pluginId = plugin.id;
          video.id = nanoid();
          return video;
        },
        onGetPlaylistVideos: (result: PlaylistVideosResult) => {
          result.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          if (result.playlist) {
            result.playlist.pluginId = plugin.id;
          }
          return result;
        },
        onGetChannelVideos: (result: ChannelVideosResult) => {
          result.items.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          result.playlists?.forEach((i) => {
            i.pluginId = plugin.id;
            i.id = nanoid();
          });
          if (result.channel) {
            result.channel.pluginId = plugin.id;
          }
          return result;
        },
        onLookupPlaylistUrl: (result: Playlist) => {
          result.id = nanoid();
          result.pluginId = plugin.id;
          result.videos.forEach((t) => {
            t.id = nanoid();
            t.pluginId = plugin.id;
          });
          return result;
        },
        onLookupVideoUrls: (result: Video[]) => {
          result.forEach((t) => {
            t.id = nanoid();
            t.pluginId = plugin.id;
          });
          return result;
        },
        onGetUserChannels: (result: SearchChannelResult) => {
          result.items.forEach((i) => {
            i.id = nanoid();
            i.pluginId = plugin.id;
          });
          return result;
        },
        onGetUserPlaylists: (result: SearchPlaylistResult) => {
          result.items.forEach((i) => {
            i.id = nanoid();
            i.pluginId = plugin.id;
          });
          return result;
        },
      };

      const host = new PluginFrameContainer(api, {
        frameSrc: srcUrl,
        sandboxAttributes: ["allow-scripts", "allow-same-origin"],
        completeMethods: completeMethods,
      });

      host.id = plugin.id;
      host.alias = plugin.alias;
      host.optionsSameOrigin = plugin.optionsSameOrigin;
      host.name = plugin.name;
      host.version = plugin.version;
      host.hasOptions = !!plugin.optionsHtml;
      host.hasPlayer = !!plugin.playerHtml;
      host.fileList = pluginFiles;
      host.manifestUrl = plugin.manifestUrl;
      const timeoutMs = 10000;
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(), timeoutMs);
      });
      await Promise.race([host.ready(), timeoutPromise]);
      await host.executeCode(plugin.script);
      return host;
    },
    []
  );

  const loadPlugins = React.useCallback(
    async (signal: AbortSignal) => {
      setPluginsFailed(false);
      try {
        const plugs = await loadAllPlugins();

        const framePromises = plugs.map((p) => loadPlugin(p));
        const frames = await Promise.all(framePromises);
        if (signal.aborted) {
          // Nothing will hold on to these, so tear down the iframes they built
          // rather than leaving them in the document.
          frames.forEach((f) => f.destroy());
          return;
        }
        setPluginFrames(frames);
      } catch (e) {
        if (!signal.aborted) {
          // Log why loading failed
          console.error("Failed to load plugins:", e);
          // i18n's `t` rather than the hook's: this callback is an effect
          // dependency, and a new `t` identity would reload every plugin.
          toast.error(i18n.t("plugins:failedPlugins"));
          setPluginsFailed(true);
        }
      } finally {
        if (!signal.aborted) {
          setPluginsLoaded(true);
        }
      }
    },
    [loadPlugin]
  );

  React.useEffect(() => {
    if (!migrationComplete) return;
    const controller = new AbortController();
    loadPlugins(controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadPlugins, migrationComplete]);

  // Router params.parse/stringify read the alias registry outside of React, so
  // keep it in step with whatever is installed. The registry is primed from the
  // database before the router renders (see src/router.tsx); this refreshes it
  // after every install, update, rename and delete.
  //
  // Sourced from the database rather than the frames, so a plugin whose frame
  // failed to load still keeps its urls working.
  React.useEffect(() => {
    const syncAliases = async () => {
      setPluginAliases(await db.plugins.toArray());
    };
    syncAliases();
  }, [pluginFrames]);

  // The OAuth callback of a sign-in started from the app's own login button
  // (usePluginLogin) comes back to the Android and iOS apps as a deep link.
  React.useEffect(() => {
    const listener = App.addListener(
      "appUrlOpen",
      (event: URLOpenListenerEvent) => {
        if (event.url.startsWith("com.videogata.app://message")) {
          const url = new URL(event.url);
          const pluginId = url.searchParams.get("pluginId");
          const message = url.searchParams.get("message") || "";
          if (pluginId) resolvePendingLogin(pluginId, message);
        }
      }
    );
    return () => {
      listener.then((l) => l.remove());
    };
  }, []);

  const setPluginAlias = React.useCallback(
    async (pluginId: string, alias: string): Promise<AliasError | null> => {
      const plugins = await db.plugins.toArray();
      if (!plugins.some((p) => p.id === pluginId)) return "invalid";

      const error = validateAlias(alias, plugins, pluginId);
      if (error) return error;

      await db.plugins.update(pluginId, { alias });
      // Refresh the registry here rather than leaving it to the effect below:
      // callers navigate as soon as this resolves, and the url they build has
      // to carry the new alias.
      setPluginAliases(await db.plugins.toArray());
      setPluginFrames((prev) =>
        prev.map((p) => {
          if (p.id === pluginId) p.alias = alias;
          return p;
        })
      );
      return null;
    },
    []
  );

  const deletePlugin = async (pluginFrame: PluginFrameContainer) => {
    const newPlugins = pluginFrames.filter((p) => p.id !== pluginFrame.id);
    setPluginFrames(newPlugins);
    await deletePluginStorage(pluginFrame.id || "");
    await db.pluginAuths.delete(pluginFrame.id || "");
  };

  const addPlugin = async (plugin: PluginInfo) => {
    if (pluginFrames.some((p) => p.id === plugin.id)) {
      setPendingUpdatePlugin(plugin);
      return;
    }
    await loadAndAddPlugin(plugin);
  };

  const loadAndAddPlugin = React.useCallback(
    async (plugin: PluginInfo) => {
      // The manifest's alias is a request: fall back to the name, and take a
      // `-N` variant when another plugin already holds it.
      plugin.alias = assignAlias(
        plugin.alias || aliasFromName(plugin.name),
        await db.plugins.toArray(),
        plugin.id
      );
      const pluginFrame = await loadPlugin(plugin);
      setPluginFrames((prev) => [...prev, pluginFrame]);
      await savePlugin(plugin);
    },
    [loadPlugin]
  );

  const updatePlugin = React.useCallback(
    async (plugin: PluginInfo, id: string, pluginFiles?: FileList) => {
      // Keep the alias the plugin already has: it's in urls the user may have
      // shared or bookmarked, and plugins auto-update on every launch.
      const existing = await db.plugins.get(id);
      plugin.alias =
        existing?.alias ??
        assignAlias(
          plugin.alias || aliasFromName(plugin.name),
          await db.plugins.toArray(),
          id
        );
      const oldPlugin = pluginFrames.find((p) => p.id === id);
      oldPlugin?.destroy();
      const pluginFrame = await loadPlugin(plugin, pluginFiles);
      // Functional update: the automatic check runs every plugin's update at
      // once, and mapping over this closure's `pluginFrames` would let the
      // second write put back the first plugin's destroyed frame.
      setPluginFrames((prev) =>
        prev.map((p) => (p.id === id ? pluginFrame : p))
      );
      await savePlugin(plugin);
    },
    [loadPlugin, pluginFrames]
  );

  React.useEffect(() => {
    const preinstall = async () => {
      if (pluginsLoaded && !pluginsPreinstalled) {
        try {
          // Make sure preinstall plugins aren't already installed
          const presinstallPlugins = defaultPlugins.filter(
            (dp) => !!dp.preinstall
          );
          const plugs = await loadAllPlugins();
          const newPlugins = presinstallPlugins.filter(
            (preinstall) => !plugs.some((pf) => pf.id === preinstall.id)
          );
          await mapAsync(newPlugins, async (newPlugin) => {
            const fileType = getFileTypeFromPluginUrl(newPlugin.url);
            const plugin = await getPlugin(fileType, true);
            if (!plugin) return;

            await loadAndAddPlugin(plugin);
          });
          dispatch(setPluginsPreInstalled());
        } finally {
          setPreinstallComplete(true);
        }
      }
    };

    preinstall();
  }, [dispatch, pluginsLoaded, pluginsPreinstalled, loadAndAddPlugin]);

  React.useEffect(() => {
    const checkUpdate = async () => {
      if (pluginsLoaded && !disableAutoUpdatePlugins && !hasUpdated.current) {
        hasUpdated.current = true;
        const updated: { name: string; version: string }[] = [];
        await mapAsync(pluginFrames, async (p) => {
          if (p.manifestUrl) {
            const fileType = getFileTypeFromPluginUrl(p.manifestUrl);
            const manifestText = await getFileText(
              fileType,
              "manifest.json",
              true
            );
            if (manifestText) {
              const manifest = JSON.parse(manifestText) as Manifest;
              if (
                manifest.version &&
                p.version &&
                semverValid(manifest.version) &&
                semverValid(p.version) &&
                semverGt(manifest.version, p.version)
              ) {
                const newPlugin = await getPlugin(fileType);

                if (newPlugin && p.id) {
                  newPlugin.id = p.id;
                  // The new manifest's own updateUrl is kept, not overwritten
                  // with the old one. Otherwise a plugin can never be moved to
                  // another host: every installed copy would go on asking the
                  // url it was first installed from, forever. getPlugin already
                  // falls back to the url it fetched from when a manifest
                  // declares no updateUrl, so a plugin that says nothing keeps
                  // the channel it had.
                  await updatePlugin(newPlugin, p.id);
                  updated.push({
                    name: newPlugin.name || p.name || p.id,
                    version: manifest.version,
                  });
                }
              }
            }
          }
        });

        if (updated.length === 0) return;

        const list = updated.map((u) => `${u.name} ${u.version}`).join(", ");
        // Logged as well as shown. A toast is easy to miss or to land while the
        // tab is in the background, and plugin code changing underneath someone
        // is worth being able to find afterwards.
        console.info("[plugins] Updated:", list);
        if (updated.length === 1) {
          toast.message(
            i18n.t("plugins:pluginUpdated", {
              name: updated[0].name,
              version: updated[0].version,
            })
          );
        } else {
          toast.message(
            i18n.t("plugins:pluginsUpdated", { count: updated.length }),
            { description: list }
          );
        }
      }
    };
    checkUpdate();
  }, [pluginsLoaded, pluginFrames, disableAutoUpdatePlugins, updatePlugin]);

  // Auto-poll localhost plugins for changes during development
  const updatePluginRef = React.useRef(updatePlugin);
  updatePluginRef.current = updatePlugin;
  React.useEffect(() => {
    if (!pluginsLoaded) return;

    const DEV_POLL_INTERVAL = 3000;
    const scriptCache = new Map<string, string>();

    const checkForUpdates = async () => {
      const dbPlugins = await db.plugins.toArray();
      const localhostPlugins = dbPlugins.filter(
        (p) => p.manifestUrl && new URL(p.manifestUrl).hostname === "localhost"
      );

      for (const dbPlugin of localhostPlugins) {
        try {
          const fileType = getFileTypeFromPluginUrl(dbPlugin.manifestUrl!);
          const newPlugin = await getPlugin(fileType, true);
          if (!newPlugin || !dbPlugin.id) continue;

          const cached = scriptCache.get(dbPlugin.id);
          if (cached === undefined) {
            // First check — seed cache, don't update
            scriptCache.set(dbPlugin.id, newPlugin.script);
            continue;
          }

          if (newPlugin.script !== cached) {
            scriptCache.set(dbPlugin.id, newPlugin.script);
            newPlugin.id = dbPlugin.id;
            // Deliberately unlike the released-update path, which lets the new
            // manifest choose where the next update comes from. A plugin served
            // from localhost still carries whatever updateUrl it will ship with
            // -- usually the CDN -- so honouring it here would redirect the copy
            // being developed away from the dev server on the first poll and end
            // the reload loop.
            newPlugin.manifestUrl = dbPlugin.manifestUrl;
            console.log(`[dev] Auto-updating plugin: ${newPlugin.name}`);
            await updatePluginRef.current(newPlugin, dbPlugin.id);
          }
        } catch {
          // Server might be down, ignore
        }
      }
    };

    const interval = setInterval(checkForUpdates, DEV_POLL_INTERVAL);
    // Run immediately to seed cache
    checkForUpdates();

    return () => clearInterval(interval);
  }, [pluginsLoaded]);

  // Register site redirect rules with the extension
  React.useEffect(() => {
    if (!pluginsLoaded || pluginFrames.length === 0) return;
    if (!hasExtension() || !window.InfoGata?.registerRedirects) return;

    const registerRedirects = async () => {
      const dbPlugins = await db.plugins.toArray();
      const rules: SiteRedirectRule[] = [];

      for (const plugin of dbPlugins) {
        const siteMatch = plugin.manifest?.siteMatch;
        if (siteMatch && siteMatch.length > 0 && plugin.id) {
          const alias = plugin.alias ?? plugin.id;
          // Without these every page of the site opens the plugin's details
          // page: a channel or a video needs a pattern of its own.
          const patternRedirects = filterValidRedirects(
            plugin.manifest?.redirects ?? [],
            plugin
          ).map((r) => ({
            pattern: r.pattern,
            redirectPath: `/s/${alias}${r.path}`,
          }));
          rules.push({
            pluginId: plugin.id,
            pluginName: plugin.name,
            appName: "VideoGata",
            appOrigin: window.location.origin,
            siteMatchPatterns: siteMatch,
            // Anything else on the site lands on the plugin's feed, which
            // falls back to its details page if it has no videos to list.
            redirectPath: `/s/${alias}`,
            patternRedirects,
          });
        }
      }

      if (rules.length > 0) {
        window.InfoGata?.registerRedirects?.(rules);
      }
    };

    registerRedirects();
    // extensionDetected is a dependency so this retries once the extension
    // injects window.InfoGata, which can happen after the app has rendered.
  }, [pluginsLoaded, pluginFrames, extensionDetected]);

  const defaultContext: PluginContextInterface = {
    addPlugin: addPlugin,
    deletePlugin: deletePlugin,
    updatePlugin: updatePlugin,
    setPluginAlias: setPluginAlias,
    plugins: pluginFrames,
    subscribeToPluginMessages,
    pluginsLoaded,
    pluginsFailed,
    preinstallComplete: preinstallComplete ?? false,
    reloadPlugins: () => loadPlugins(new AbortController().signal),
  };

  const handleClose = () => {
    setPendingPlugins(null);
  };

  const handleConfirmUpdate = async () => {
    if (pendingUpdatePlugin?.id) {
      await updatePlugin(pendingUpdatePlugin, pendingUpdatePlugin.id);
    }
    setPendingUpdatePlugin(null);
  };

  const handleCloseUpdate = () => {
    setPendingUpdatePlugin(null);
  };

  return (
    <PluginsContext.Provider value={defaultContext}>
      {props.children}
      <ConfirmPluginDialog
        open={Boolean(pendingPlugins)}
        plugins={pendingPlugins || []}
        handleClose={handleClose}
      />
      <ConfirmUpdatePluginDialog
        open={Boolean(pendingUpdatePlugin)}
        plugin={pendingUpdatePlugin}
        onConfirm={handleConfirmUpdate}
        onClose={handleCloseUpdate}
      />
    </PluginsContext.Provider>
  );
};

export default PluginsContext;
