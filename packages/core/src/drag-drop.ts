/**
 * Who handles a drop on a sheet.
 *
 * Foundry's sheets listen for drops on the whole window. An entry in
 * `static DRAG_DROP` with a `dropSelector` listens on an element inside it,
 * and a drop bubbles from one to the other. Both call the same `_onDrop`, so
 * without this the sheet handles one drop twice.
 */
export function handleDropOnce(
  sheet: object,
  onDrop: (event: DragEvent) => unknown,
): (event: DragEvent) => unknown {
  return (event) => {
    event.stopPropagation();
    return onDrop.call(sheet, event);
  };
}
