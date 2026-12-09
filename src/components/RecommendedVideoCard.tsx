import { Video } from "@/plugintypes";
import { formatSeconds, getThumbnailImage } from "@infogata/utils";
import { playlistThumbnailSize } from "@/utils";
import { isPortrait } from "@/lib/thumbnails";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import DOMPurify from "dompurify";
import React from "react";
import { useTranslation } from "react-i18next";
import TimeAgo from "timeago-react";
import VideoMenu from "./VideoMenu";

interface Props {
  video: Video;
}

/** Not user-facing copy, so it lives here rather than in the locale files. */
const META_SEPARATOR = " · ";

/**
 * A compact, side-by-side take on HomeVideoCard for the watch page's sidebar.
 * The thumbnail, title and channel are separate links rather than one link
 * around the whole card, so the channel can be opened on its own.
 */
const RecommendedVideoCard: React.FC<Props> = (props) => {
  const { video } = props;
  const { t } = useTranslation();
  const image = getThumbnailImage(video.images, playlistThumbnailSize);
  const portrait = isPortrait(video.images);
  const numberFormatter = Intl.NumberFormat("en", { notation: "compact" });

  const videoParams = {
    pluginId: video.pluginId || "",
    apiId: video.apiId || "",
  };
  const channelParams = {
    pluginId: video.pluginId || "",
    apiId: video.channelApiId || "",
  };

  // A stream plays through its channel's live page; see HomeVideoCard.
  const watchLink = video.isLive
    ? ({
        to: "/s/$pluginId/channels/$apiId/live",
        params: channelParams,
      } as const)
    : ({ to: "/s/$pluginId/videos/$apiId", params: videoParams } as const);

  const meta: React.ReactNode[] = [];
  if (video.views) {
    const count = numberFormatter.format(video.views);
    meta.push(
      video.isLive
        ? t("numberOfViewers", { viewerCount: count })
        : t("numberOfViews", { count: video.views, viewCount: count }),
    );
  }
  if (video.uploadDate) {
    meta.push(<TimeAgo datetime={video.uploadDate} />);
  }

  return (
    <div className="group flex gap-2.5">
      <Link
        {...watchLink}
        className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:w-44"
      >
        {image && (
          <img
            src={image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className={cn(
              "mx-auto",
              portrait
                ? "h-full w-auto max-w-full object-contain"
                : "size-full object-cover",
            )}
          />
        )}
        {video.isLive ? (
          <span className="pointer-events-none absolute bottom-1 right-1 rounded bg-destructive px-1 py-0.5 text-[11px] font-semibold uppercase leading-none text-white">
            {t("live")}
          </span>
        ) : (
          !!video.duration && (
            <span className="pointer-events-none absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[11px] font-medium leading-none text-white tabular-nums">
              {formatSeconds(video.duration)}
            </span>
          )
        )}
      </Link>
      <div className="flex min-w-0 flex-1 items-start gap-1">
        <div className="min-w-0 flex-1">
          <Link {...watchLink} className="block">
            <h3
              className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary"
              title={video.title}
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(video.title),
              }}
            />
          </Link>
          {video.channelName &&
            (video.channelApiId ? (
              <Link
                to="/s/$pluginId/channels/$apiId"
                params={channelParams}
                className="mt-1 block truncate text-xs text-muted-foreground hover:text-foreground"
              >
                {video.channelName}
              </Link>
            ) : (
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {video.channelName}
              </p>
            ))}
          {meta.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {meta.map((part, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span aria-hidden>{META_SEPARATOR}</span>}
                  {part}
                </React.Fragment>
              ))}
            </p>
          )}
        </div>
        {!video.isLive && <VideoMenu video={video} />}
      </div>
    </div>
  );
};

export default RecommendedVideoCard;
