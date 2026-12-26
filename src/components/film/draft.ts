import { useState } from 'react';

// Each lab keeps its last working copy in this document. A different shared
// recipe always opens on its own terms, and a reload clears temporary work.
export function createLabDraft<T>() {
  let last: { recipe?: string; value: T } | undefined;
  return function useLabDraft(recipe: string | undefined, initial: () => T) {
    const [value, setValue] = useState(() => (last && last.recipe === recipe ? last.value : initial()));
    function change(next: T) {
      last = { recipe, value: next };
      setValue(next);
    }
    return [value, change] as const;
  };
}
