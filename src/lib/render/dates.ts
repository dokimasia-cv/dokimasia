const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2025-04" -> "Apr 2025", "2024" -> "2024".
export const showDate = (iso?: string): string => {
  if (!iso) return "";
  const [y, m] = iso.split("-");
  return m ? `${MONTHS[Number(m) - 1] ?? m} ${y}` : y;
};

export const showRange = (start?: string, end?: string): string => {
  if (!start && !end) return "";
  return `${showDate(start)} - ${end ? showDate(end) : "Present"}`;
};
