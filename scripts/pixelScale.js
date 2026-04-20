// oxlint-disable-next-line no-unused-vars
function pixelIntegerZoom(input, multiple) {
  multiple = Math.floor(multiple);
  if (multiple < 2) {
    return input;
  }
  const output = [];
  for (const row of input) {
    const newRowList = Array.from({ length: multiple });
    for (const grid of row) {
      for (let i = 0; i < newRowList.length; i++) {
        if (!newRowList[i]) {
          newRowList[i] = [];
        }
        newRowList[i].push(...Array.from({ length: multiple }).map(() => grid));
      }
    }
    output.push(...newRowList);
  }

  return output;
}
