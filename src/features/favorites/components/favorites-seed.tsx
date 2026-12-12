import { unstable_rethrow } from "next/navigation";
import { getMyFavoriteIds } from "../queries";
import { SeedFavorites } from "./favorites-provider";

/** Streams the user's saved creator ids into <FavoritesProvider>. Render inside <Suspense>. */
export async function FavoritesSeed() {
  let ids: string[] | null;
  try {
    ids = await getMyFavoriteIds();
  } catch (error) {
    unstable_rethrow(error); // let Next's prerender/dynamic signals through
    // Never break the page over favourites: hearts still work, and a save re-checks the session.
    console.error("FavoritesSeed failed", error);
    return <SeedFavorites signedIn ids={[]} />;
  }
  return <SeedFavorites signedIn={ids !== null} ids={ids ?? []} />;
}
