// Only the local, fully editable review fixture needs an in-memory IndexedDB.
// The built-in example tour reads the same data directly without a database.
import { exampleLibrary } from "../src/client/foundation/examples";
import { changeWorkspace } from "../src/client/foundation/library";
import { putGeometry } from "../src/client/foundation/route-store";
import { makeStoredPhoto, putPhotos } from "../src/client/foundation/photo-store";

export async function seedLibrary(sv) {
  const { workspace, images, geometry } = await exampleLibrary(sv);
  for (const path of Object.values(geometry)) {
    await putGeometry("guest", path);
  }
  await putPhotos(
    await Promise.all(
      [...images].map(async ([id, url]) =>
        makeStoredPhoto("guest", id, await (await fetch(url)).blob()),
      ),
    ),
  );
  await changeWorkspace("guest", (local) => {
    local.records = workspace.records;
  });
}
