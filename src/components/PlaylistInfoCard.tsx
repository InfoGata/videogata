import { cn } from "@/lib/utils";
import DOMPurify from "dompurify";
import React from "react";
import { useTranslation } from "react-i18next";
import { ImageInfo } from "../plugintypes";
import PlaylistImage from "./PlaylistImage";
import { buttonVariants } from "./ui/button";
import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

interface PlaylistInfoCardProps {
  name: string;
  images?: ImageInfo[];
  isLive?: boolean;
  pluginId?: string;
  channelApiId?: string;
  originalUrl?: string;
}

// The url comes from a plugin, so only web links are shown: a javascript: url
// would run in the app's origin. "https://www.youtube.com/@name" reads as
// "youtube.com/@name"; the query stays, since a playlist's id is in it.
const parseWebUrl = (url?: string) => {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return undefined;
    }
    return {
      href: parsed.href,
      label:
        parsed.hostname.replace(/^www\./, "") +
        parsed.pathname.replace(/\/$/, "") +
        parsed.search,
    };
  } catch {
    return undefined;
  }
};

const PlaylistInfoCard: React.FC<PlaylistInfoCardProps> = (props) => {
  const { name, images, pluginId, channelApiId, isLive, originalUrl } = props;
  const { t } = useTranslation();
  const sanitizer = DOMPurify.sanitize;
  const link = parseWebUrl(originalUrl);

  return (
    <div className="flex">
      <div>
        <PlaylistImage images={images} />
      </div>
      <div>
        <h3
          className="text-2xl"
          dangerouslySetInnerHTML={{
            __html: sanitizer(name),
          }}
        />
        {link && (
          <a
            className="text-muted-foreground mb-2 flex w-fit max-w-full items-center gap-1 text-sm hover:underline"
            href={link.href}
            target="_blank"
            rel="noreferrer"
            title={t("originalUrl")}
          >
            <span className="truncate">{link.label}</span>
            <ExternalLink className="size-3.5 shrink-0" />
          </a>
        )}
        {isLive && (
          <Link
            className={cn(
              buttonVariants({ variant: "destructive" }),
              "rounded-full"
            )}
            to="/s/$pluginId/channels/$apiId/live"
            params={{ pluginId: pluginId || "", apiId: channelApiId || "" }}
          >
            {t("live")}
          </Link>
        )}
      </div>
    </div>
  );
};

export default PlaylistInfoCard;
