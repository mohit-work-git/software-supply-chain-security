export const projectFindingsStyles = {
  page: "flex flex-col gap-6",
  filters: "grid gap-3 md:grid-cols-4",
  list: "flex flex-col gap-3",
  item: "rounded-lg border border-border bg-surface p-4",
  meta: "mt-2 flex flex-wrap gap-2 text-sm text-muted",
  actions: "mt-3 flex flex-wrap gap-2",
  explanation: "mt-3 flex flex-col gap-3 rounded-md bg-surface-muted p-4 text-sm",
  explanationHeading: "font-medium",
  explanationText: "mt-1 whitespace-pre-wrap break-words",
  codeExample:
    "mt-1 overflow-x-auto rounded-md border border-border bg-surface p-3 text-xs",
} as const;
