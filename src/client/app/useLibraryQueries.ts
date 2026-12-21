import { useCallback, useMemo } from "react";
import { collectionMemberships, visitOwner } from "../../shared/visits";
import { categoryName } from "../../shared/category-names";
import {
  type LibraryFilters,
  liveCategories,
  livePlaces,
  libraryVisits,
  selectPlaces,
} from "../foundation/library-selectors";
import type { Workspace } from "../foundation/library";
import type { Preferences } from "../foundation/preferences";
import { uniqueCollectionNames, type LocalRecord } from "../../shared/model";

export function useLibraryQueries({
  workspace,
  personalWorkspace,
  scope,
  selectedFamily,
  prefs,
  search,
  filter,
  visitFilter,
  extra,
  sort,
  selected,
  currentPosition,
}: {
  workspace: Workspace | null;
  personalWorkspace: Workspace | null;
  scope: string;
  selectedFamily: string | null;
  prefs: Preferences;
  search: string;
  filter: string;
  visitFilter: string;
  extra: LibraryFilters;
  sort: string;
  selected: string | null;
  currentPosition: GeolocationPosition | null;
}) {
  const categories = useMemo(() => liveCategories(workspace), [workspace]);
  const categoryLabel = useCallback(
    (r: LocalRecord) => (r.kind === "category" ? categoryName(r.value, prefs.language) : ""),
    [prefs.language],
  );
  const categoryIndex = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const categoryFor = useCallback(
    (id: string) => categoryIndex.get(id) ?? categoryIndex.get("other"),
    [categoryIndex],
  );
  const places = useMemo(() => livePlaces(workspace), [workspace]);
  const visits = useMemo(
    () => libraryVisits(scope, workspace, personalWorkspace),
    [scope, workspace, personalWorkspace],
  );
  const personal = visitOwner(scope) === scope ? workspace : personalWorkspace;
  const memberships = useMemo(
    () => collectionMemberships(personal?.key === visitOwner(scope) ? personal.records : [], scope),
    [scope, personal],
  );
  const collections = useMemo(
    () =>
      uniqueCollectionNames(places.flatMap((p) => memberships.get(p.id) ?? [])).sort((a, b) =>
        a.localeCompare(b, prefs.language),
      ),
    [memberships, places, prefs.language],
  );
  const sortPosition = sort === "closest" || extra.radius ? currentPosition : null;
  const filtered = useMemo(
    () =>
      selectPlaces({
        places,
        categories,
        visits,
        search,
        filter,
        visitFilter,
        extra,
        memberships,
        sort,
        language: prefs.language,
        currentPosition: sortPosition,
      }),
    [
      places,
      categories,
      visits,
      search,
      filter,
      visitFilter,
      extra,
      memberships,
      sort,
      prefs.language,
      sortPosition,
    ],
  );
  const current = useMemo(
    () => (selected ? places.find((p) => p.id === selected) : undefined),
    [places, selected],
  );
  const conflicts = useMemo(
    () => [
      ...(workspace?.records.filter((r) => r.conflict) ?? []),
      ...(visitOwner(scope) !== scope && personalWorkspace?.key === visitOwner(scope)
        ? personalWorkspace.records.filter(
            (r) => r.kind === "visit" && r.conflict && r.value.libraryId === selectedFamily,
          )
        : []),
    ],
    [workspace, personalWorkspace, scope, selectedFamily],
  );

  return {
    categories,
    categoryLabel,
    categoryFor,
    places,
    visits,
    filtered,
    current,
    conflicts,
    memberships,
    collections,
  };
}
