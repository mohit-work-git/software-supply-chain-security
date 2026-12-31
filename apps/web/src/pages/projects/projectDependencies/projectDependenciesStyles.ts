export const projectDependenciesStyles = {
  page: "flex flex-col gap-6",
  tableWrap:
    "relative overflow-x-auto rounded-lg border border-border bg-surface after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-8 after:bg-gradient-to-l after:from-surface after:to-transparent md:after:hidden",
  scrollHint: "text-sm text-muted md:hidden",
  table: "min-w-full text-left text-sm",
  head: "border-b border-border bg-surface-muted text-muted",
  cell: "px-3 py-2",
} as const;
