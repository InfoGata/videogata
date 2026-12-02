import { ThumbsUpIcon } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { PluginFrameContainer } from "../contexts/PluginsContext";
import { VideoComment } from "../plugintypes";
import { getThumbnailImage } from "@infogata/utils";
import { searchThumbnailSize } from "../utils";
import PluginCommentReplies from "./PluginCommentReplies";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";

interface CommentProps {
  comment: VideoComment;
  plugin: PluginFrameContainer | undefined;
}

const Comment: React.FC<CommentProps> = (props) => {
  const { comment, plugin } = props;
  const image = getThumbnailImage(comment.images, searchThumbnailSize);
  const [loadReplies, setLoadReplies] = React.useState(false);
  const numberFormatter = Intl.NumberFormat("en", { notation: "compact" });
  const { t } = useTranslation();

  const onLoadReplies = () => {
    setLoadReplies(true);
  };

  const replyElement = loadReplies ? (
    <PluginCommentReplies comment={comment} plugin={plugin} />
  ) : (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 text-primary"
      onClick={onLoadReplies}
    >
      {t("viewReplies")}
    </Button>
  );
  const createdDate =
    comment.createdDate &&
    new Date(comment.createdDate).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="flex gap-3">
      <Avatar className="size-9 shrink-0">
        <AvatarImage alt={comment.author} src={image} />
        <AvatarFallback>{comment.author.slice(0, 2)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-medium">{comment.author}</span>
          {createdDate && (
            <span className="text-xs text-muted-foreground">{createdDate}</span>
          )}
        </div>
        <p className="mt-1 text-sm whitespace-pre-line break-words">
          {comment.content}
        </p>
        {!!comment.likes && (
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ThumbsUpIcon className="size-3.5" />
            {numberFormatter.format(comment.likes)}
          </div>
        )}
        {!!comment.replyCount && <div className="mt-1">{replyElement}</div>}
      </div>
    </div>
  );
};

export default Comment;
