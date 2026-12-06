export const formatINR = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

export const shortName = (name = "") => name.replace(/\(\d{6,}\)\s*$/, "").trim();
