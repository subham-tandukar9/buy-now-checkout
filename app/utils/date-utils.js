export function getLastDays(count = 7) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  return Array.from({ length: count }, (_, index) => {
    const start = new Date(today);
    start.setUTCDate(today.getUTCDate() - (count - 1 - index));

    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 1);

    return {
      key: start.toISOString().slice(0, 10),
      date: start.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      start,
      end,
    };
  });
}
