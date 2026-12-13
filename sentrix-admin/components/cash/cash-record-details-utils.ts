export const parseCashRecordDate = (dateString: Date | string): Date => {
  if (dateString instanceof Date) return dateString;

  if (typeof dateString === "string") {
    const datePart = dateString.split("T")[0];
    if (datePart && datePart.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = datePart.split("-").map(Number);
      return new Date(year, month - 1, day);
    }
  }

  return new Date(dateString);
};
