export function DocsButtonLabel({ word }: { readonly word: string }) {
  return (
    <span aria-hidden className="docs-button-label">
      {word}
    </span>
  );
}
