import React from "react";
import { ImageInfo } from "../plugintypes";
import { getThumbnailImage } from "@infogata/utils";
import { playlistThumbnailSize } from "../utils";

interface PlaylistImageProps {
  images?: ImageInfo[];
}

const PlaylistImage: React.FC<PlaylistImageProps> = (props) => {
  const { images } = props;
  const image = getThumbnailImage(images, playlistThumbnailSize);
  // YouTube's avatar host (yt3) intermittently answers 429 to a localhost
  // referrer, so channel avatars break in dev without this.
  return <img src={image} className="h-48" referrerPolicy="no-referrer" />;
};

export default PlaylistImage;
