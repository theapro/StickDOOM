"use client";

import Image, { type ImageProps } from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ProtectedImageProps = ImageProps & {
  frameClassName?: string;
};

/**
 * Catalog media that is harder to casually save: no drag, no context menu.
 * Determined users can still capture the screen.
 *
 * For `fill`, pass a positioned frame (`absolute inset-0`) so the image has a real box.
 * Do not also pass `relative` on that frame — Next.js `fill` needs one clear containing block.
 */
export function ProtectedImage({
  frameClassName,
  className,
  alt,
  fill,
  ...props
}: ProtectedImageProps) {
  return (
    <span
      className={cn(
        "overflow-hidden",
        fill ? "block" : "relative inline-block max-w-full",
        frameClassName,
      )}
      onContextMenu={(event) => event.preventDefault()}
    >
      <Image
        {...props}
        alt={alt}
        fill={fill}
        draggable={false}
        className={cn("select-none [-webkit-user-drag:none]", className)}
      />
    </span>
  );
}

/** Wrap any media region (for example a WebGL stage) with the same download deterrents. */
export function ProtectMedia({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </div>
  );
}
