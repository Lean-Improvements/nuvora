// `## Título {#ancla}` → el encabezado lleva id="ancla" y el texto queda sin `{#ancla}`.
// Así los enlaces a una sección no cambian aunque se reescriba su título.

const ID = /\s*\{#([a-z0-9-]+)\}\s*$/;

/** @param {any} node @param {(n: any) => void} fn */
function walk(node, fn) {
  fn(node);
  for (const child of node.children ?? []) walk(child, fn);
}

export default function remarkHeadingId() {
  /** @param {any} tree */
  return (tree) =>
    walk(tree, (node) => {
      if (node.type !== 'heading') return;
      const last = node.children.at(-1);
      const m = last?.type === 'text' ? last.value.match(ID) : null;
      if (!m) return;
      last.value = last.value.replace(ID, '');
      node.data ??= {};
      node.data.hProperties = { ...node.data.hProperties, id: m[1] };
    });
}
