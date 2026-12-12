"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { loadFavoriteIdsAction, setFavoriteAction, type SetFavoriteResult } from "../actions";

type FavoritesContextValue = {
  /** null until the first load finishes. */
  signedIn: boolean | null;
  isSaved: (talentId: string) => boolean;
  setSaved: (talentId: string, saved: boolean) => Promise<SetFavoriteResult>;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/**
 * Holds the signed-in user's saved creator ids for every heart on the page. It loads after the
 * static shell, so cached catalogue pages stay static; changes are applied optimistically.
 */
export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [ids, setIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let alive = true;
    loadFavoriteIdsAction()
      .then((res) => {
        if (!alive) return;
        setSignedIn(res.signedIn);
        setIds(new Set(res.ids));
      })
      .catch(() => alive && setSignedIn(false));
    return () => {
      alive = false;
    };
  }, []);

  const apply = useCallback((talentId: string, saved: boolean) => {
    setIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(talentId);
      else next.delete(talentId);
      return next;
    });
  }, []);

  const setSaved = useCallback(
    async (talentId: string, saved: boolean) => {
      apply(talentId, saved);
      const res = await setFavoriteAction(talentId, saved);
      if (!res.ok) {
        apply(talentId, !saved);
        if (res.signedOut) setSignedIn(false);
      }
      return res;
    },
    [apply],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({ signedIn, isSaved: (id) => ids.has(id), setSaved }),
    [signedIn, ids, setSaved],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue | null {
  return useContext(FavoritesContext);
}
