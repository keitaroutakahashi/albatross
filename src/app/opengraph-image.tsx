import { renderCommonImage } from "@/app/_features/share/image/common-image";
import { SHARE_IMAGE_SIZE } from "@/app/_features/share/image/render";

export const alt = "Albatross";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderCommonImage();
}
