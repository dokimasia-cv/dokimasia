const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2025-04" -> "Apr 2025", "2024" -> "2024".
export function showDate(iso?: string): string {
  if (!iso) return "";
  const [y, m] = iso.split("-");
  return m ? `${MONTHS[Number(m) - 1] ?? m} ${y}` : y;
}

export function showRange(start?: string, end?: string): string {
  if (!start && !end) return "";
  return `${showDate(start)} - ${end ? showDate(end) : "Present"}`;
}
