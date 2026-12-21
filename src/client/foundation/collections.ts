import { collectionsSchema } from "../../shared/model";
import { visitEntity, visitOwner } from "../../shared/visits";
import { changeWorkspace } from "./library";
import { sameValue, write } from "./library-records";

// Store memberships only inside the account's private visit, including when
// the place belongs to a group. Never mutate the shared place itself.
export async function saveCollections(
  scope: string,
  placeId: string,
  names: string[],
  expected: string[],
  isCurrent = () => true,
) {
  const parsed = collectionsSchema.safeParse(names);
  if (!parsed.success) {
    throw new Error("collectionLimit");
  }
  const visit = await visitEntity(scope, placeId, "none", parsed.data);

  return changeWorkspace(
    visitOwner(scope),
    (w) => {
      const current = w.records.find((r) => r.id === visit.id);
      if (current?.kind === "visit" && !current.deleted) {
        if (!sameValue(current.value.collections ?? [], expected)) {
          throw new Error("placeChanged");
        }
        visit.value.status = current.value.status;
      } else if (expected.length) {
        throw new Error("placeChanged");
      }
      if (sameValue(expected, parsed.data)) {
        return false;
      }
      write(w, visit);
      if (scope === "guest") {
        w.records.find((r) => r.id === placeId)!.generation++;
      }
    },
    { isCurrent, requirePlace: { workspace: scope, id: placeId } },
  );
}
