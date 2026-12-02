import DOMPurify from "dompurify";
import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Video } from "../plugintypes";
import VideoDescrption from "./VideoDescrption";
import VideoMenu from "./VideoMenu";
import { Button } from "./ui/button";
import TimeAgo from "timeago-react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";

interface PluginVideoInfoProps {
  video: Video;
}

const PluginVideoInfo: React.FC<PluginVideoInfoProps> = (props) => {
  const { video } = props;
  const { t } = useTranslation();
  const [showMore, setShowMore] = React.useState(false);
  const numberFormatter = Intl.NumberFormat("en", { notation: "compact" });

  // Only a description taller than the collapsed box gets the toggle; a
  // short one would just have its last line covered by the fade.
  const boxRef = React.useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = React.useState(false);
  React.useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      if (!showMore) setOverflows(box.scrollHeight > box.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [showMore, video.description]);

  const toggleShowMore = () => {
    setShowMore(!showMore);
  };

  const sanitizer = DOMPurify.sanitize;

  const channelParams = {
    pluginId: video.pluginId || "",
    apiId: video.channelApiId || "",
  };

  return (
    <div className="mt-3 mb-6">
      <h1
        className="text-xl font-semibold leading-snug break-words"
        dangerouslySetInnerHTML={{
          __html: sanitizer(video.title),
        }}
      />
      <div className="mt-2 flex items-center justify-between gap-4">
        {video.channelApiId ? (
          <Link
            to="/s/$pluginId/channels/$apiId"
            params={channelParams}
            className="truncate font-medium hover:underline"
          >
            {video.channelName}
          </Link>
        ) : (
          <span className="truncate font-medium">{video.channelName}</span>
        )}
        <div className="flex shrink-0 items-center gap-2">
          {video.likes ? (
            <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium">
              <ThumbsUpIcon className="size-4" />
              {numberFormatter.format(video.likes)}
            </span>
          ) : null}
          {video.dislikes ? (
            <span className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium">
              <ThumbsDownIcon className="size-4" />
              {numberFormatter.format(video.dislikes)}
            </span>
          ) : null}
          <VideoMenu video={video} notCardVideo />
        </div>
      </div>
      <div
        ref={boxRef}
        className={cn(
          "relative mt-3 overflow-hidden rounded-xl bg-muted p-3 text-sm",
          !showMore && "max-h-24",
        )}
      >
        <div className="space-x-2 font-medium">
          {!!video.views && (
            <span>
              {t("numberOfViews", {
                count: video.views,
                viewCount: numberFormatter.format(video.views),
              })}
            </span>
          )}
          {video.uploadDate && <TimeAgo datetime={video.uploadDate} />}
        </div>
        {video.description ? (
          <VideoDescrption description={video.description} />
        ) : null}
        {/*
          Collapsed, the button sits on a fade so it doesn't cover a line of
          the description mid-word.
        */}
        {(overflows || showMore) && (
          <div
            className={cn(
              "flex justify-end",
              !showMore &&
                "absolute inset-x-0 bottom-0 bg-gradient-to-t from-muted via-muted to-transparent pt-6",
            )}
          >
            <Button onClick={toggleShowMore} variant="ghost" size="sm">
              {showMore ? t("showLess") : t("showMore")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PluginVideoInfo;
