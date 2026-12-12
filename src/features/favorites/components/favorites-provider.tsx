"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setFavoriteAction, type SetFavoriteResult } from "../actions";

type FavoritesContextValue = {
  /** null until the first load finishes. */
  signedIn: boolean | null;
  isSaved: (talentId: string) => boolean;
  setSaved: (talentId: string, saved: boolean) => Promise<SetFavoriteResult>;
  seed: (signedIn: boolean, ids: string[]) => void;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/**
 * Holds the signed-in user's saved creator ids for every heart on the page. The ids stream in from
 * <FavoritesSeed> (a Suspense'd server component), so cached catalogue pages stay static and no
 * request is fired on load. Changes are applied optimistically.
 */
export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [ids, setIds] = useState<Set<string>>(() => new Set());

  const seed = useCallback((isSignedIn: boolean, savedIds: string[]) => {
    setSignedIn(isSignedIn);
    setIds(new Set(savedIds));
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
    () => ({ signedIn, isSaved: (id) => ids.has(id), setSaved, seed }),
    [signedIn, ids, setSaved, seed],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue | null {
  return useContext(FavoritesContext);
}

/** Hands the server-loaded ids to the provider once, after hydration. */
export function SeedFavorites({ signedIn, ids }: { signedIn: boolean; ids: string[] }) {
  const seed = useContext(FavoritesContext)?.seed;
  const key = ids.join(",");
  useEffect(() => {
    seed?.(signedIn, key ? key.split(",") : []);
  }, [seed, signedIn, key]);
  return null;
}
