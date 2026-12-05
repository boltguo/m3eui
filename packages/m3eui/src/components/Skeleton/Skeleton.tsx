"use client";

import * as React from "react";
import { type M3EShapeName, getMaterialShape } from "../../tokens/shapes.js";
import { SkeletonBase } from "../../internal/skeletonBase.js";

export interface M3ESkeletonProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "className" | "style"> {
  readonly variant?: "text" | "rectangular" | "rounded" | "circular";
  readonly shape?: M3EShapeName;
  readonly width?: number | string;
  readonly height?: number | string;
  readonly animated?: boolean;
  readonly className?: string;
  readonly style?: React.CSSProperties;
}

function toCssSize(value: number | string): string {
  return typeof value === "number" ? `${value}px` : value;
}

export const Skeleton = React.forwardRef<HTMLSpanElement | SVGSVGElement, M3ESkeletonProps>(function Skeleton(
  {
    variant = "rounded",
    shape,
    width,
    height,
    animated = true,
    className,
    style,
    ...rest
  },
  ref,
): React.JSX.Element {
  if (shape) {
    const resolvedWidth =
      width !== undefined
        ? toCssSize(width)
        : height !== undefined
          ? toCssSize(height)
          : "56px";
    const resolvedHeight =
      height !== undefined
        ? toCssSize(height)
        : width !== undefined
          ? toCssSize(width)
          : "56px";
    const preserveAspectRatio =
      width !== undefined && height !== undefined && width !== height
        ? "none"
        : "xMidYMid meet";
    const shapeDef = getMaterialShape(shape);

    return (
      <svg
        {...(rest as React.SVGProps<SVGSVGElement>)}
        ref={ref as React.Ref<SVGSVGElement>}
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio={preserveAspectRatio}
        aria-hidden="true"
        className={
          className
            ? `m3e-skeleton m3e-skeleton--shape ${className}`
            : "m3e-skeleton m3e-skeleton--shape"
        }
        data-animated={animated ? "" : undefined}
        style={{
          width: resolvedWidth,
          height: resolvedHeight,
          ...style,
        }}
      >
        <path d={shapeDef.previewSvgPath} fill="currentColor" />
      </svg>
    );
  }

  return (
    <SkeletonBase
      {...rest}
      ref={ref as React.Ref<HTMLSpanElement>}
      variant={variant}
      width={width}
      height={height}
      animated={animated}
      className={className}
      style={style}
    />
  );
});
