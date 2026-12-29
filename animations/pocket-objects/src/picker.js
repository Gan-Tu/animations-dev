import { galleryRows } from '../catalog.mjs';

export function setupPicker(scenes, select) {
  const picker = document.getElementById('picker');
  for (const [, row] of galleryRows) {
    for (const { name, slug } of row) picker.add(new Option(name, slug));
  }
  picker.onchange = () => {
    const index = scenes.findIndex(({ slug }) => slug === picker.value);
    picker.blur();
    if (index < 0) location.assign('/' + picker.value);
    else select(index);
  };
  return picker;
}
