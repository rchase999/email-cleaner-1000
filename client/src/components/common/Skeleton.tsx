interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
}

export function Skeleton({ className = '', width, height }: SkeletonProps) {
  return (
    <div
      className={`bg-bg-hover rounded animate-pulse ${className}`}
      style={{ width, height }}
    />
  );
}
