import { cn } from "../lib/utils";
import { ICONS, type IconName } from "./icons";

export function DocsIcon({
  name,
  className,
}: {
  readonly name: IconName;
  readonly className?: string | undefined;
}) {
  return (
    <i aria-hidden className={cn("docs-icon", className)}>
      {ICONS[name]}
    </i>
  );
}
