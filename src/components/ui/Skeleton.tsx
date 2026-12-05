export function ProductCardSkeleton() {
  return (
    <div className="bg-white dark:bg-[#14161A] border border-neutral-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-neutral-200 dark:bg-neutral-800" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-1/2 bg-neutral-200 dark:bg-neutral-800 rounded" />
        <div className="h-4 w-3/4 bg-neutral-200 dark:bg-neutral-800 rounded" />
        <div className="h-3 w-full bg-neutral-200 dark:bg-neutral-800 rounded" />
        <div className="flex justify-between pt-2">
          <div className="h-5 w-20 bg-neutral-200 dark:bg-neutral-800 rounded" />
          <div className="h-7 w-16 bg-neutral-200 dark:bg-neutral-800 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
