import { defaultFilters, type LibraryFilters } from "../foundation/library-selectors";
import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { mapURL, directionsURL, type Place, type MapAction } from "../../shared/model";
import { mapProviders } from "../foundation/map-providers";
import { openMapLink } from "../foundation/map-links";
import type { Preferences } from "../foundation/preferences";

export function useBrowsing(
  scope: string,
  hasPosition: boolean,
  prefs: Preferences,
  setPrefs: Dispatch<SetStateAction<Preferences>>,
) {
  const [maps, setMaps] = useState<{ place: Place; action: MapAction } | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [visitFilter, setVisitFilter] = useState("all");
  const [extra, setExtra] = useState<LibraryFilters>(defaultFilters);
  const [fallback, setFallback] = useState(false);
  const [sort, changeSort] = useState("newest");

  const setSort = (next: string) => {
    setFallback(false);
    changeSort(next);
  };

  const [selected, setSelected] = useState<string | null>(null);
  const [libraryView, setLibraryView] = useState<"list" | "map" | "split" | "gallery">("list");
  const [wide, setWide] = useState(() => matchMedia("(min-width:1000px)").matches);
  useEffect(() => {
    const query = matchMedia("(min-width:1000px)");

    const update = () => {
      setWide(query.matches);
      if (!query.matches) {
        setLibraryView((v) => (v === "split" ? "list" : v));
      }
    };

    query.addEventListener("change", update);
    update();

    return () => query.removeEventListener("change", update);
  }, []);
  const [fullscreenDetails, setFullscreenDetails] = useState(false);
  const [fullscreenScope, setFullscreenScope] = useState<string | null>(null);
  const [mapFocus, setMapFocus] = useState<{
    workspace: string;
    id: string;
    request: number;
  } | null>(null);
  useEffect(() => {
    if (!hasPosition && sort === "closest") {
      changeSort("newest");
      setFallback(true);
    }
  }, [hasPosition, sort]);
  useEffect(() => setFullscreenScope(null), [scope, libraryView]);

  const reset = () => {
    setMaps(null);
    setSearch("");
    setFilter("all");
    setVisitFilter("all");
    setExtra(defaultFilters);
    setFallback(false);
    setSelected(null);
    setMapFocus(null);
    setFullscreenScope(null);
    setFullscreenDetails(false);
  };

  const openMaps = (place: Place) => {
    if (prefs.provider && mapProviders().includes(prefs.provider)) {
      openMapLink(mapURL(prefs.provider, place));
    } else {
      setMaps({ place, action: "show" });
    }
  };

  const navigate = (place: Place) => {
    if (prefs.provider === "google" || prefs.provider === "apple") {
      openMapLink(directionsURL(prefs.provider, place));
    } else {
      setMaps({ place, action: "navigate" });
    }
  };

  const chooseProvider = (provider: Preferences["provider"]) => {
    setPrefs((previous) => ({ ...previous, provider }));
    setMaps(null);
  };

  return {
    maps,
    setMaps,
    openMaps,
    navigate,
    chooseProvider,
    search,
    setSearch,
    filter,
    setFilter,
    visitFilter,
    setVisitFilter,
    extra,
    setExtra,
    wide,
    fallback,
    setFallback,
    sort,
    setSort,
    selected,
    setSelected,
    libraryView,
    setLibraryView,
    fullscreenDetails,
    setFullscreenDetails,
    fullscreenScope,
    setFullscreenScope,
    mapFocus,
    setMapFocus,
    reset,
  };
}
