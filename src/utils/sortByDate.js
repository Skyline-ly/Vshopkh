export function sortByDate(items, getDate, order = "newest") {
  return [...items].sort((first, second) => {
    const firstTime = new Date(getDate(first)).getTime();
    const secondTime = new Date(getDate(second)).getTime();
    const firstIsValid = Number.isFinite(firstTime);
    const secondIsValid = Number.isFinite(secondTime);

    if (!firstIsValid) return secondIsValid ? 1 : 0;
    if (!secondIsValid) return -1;

    return order === "oldest"
      ? firstTime - secondTime
      : secondTime - firstTime;
  });
}
