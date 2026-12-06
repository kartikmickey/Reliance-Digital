export const addressValidators = {
  name: (v) => (v.trim().length < 2 ? "Enter your full name" : ""),
  phone: (v) => (/^[6-9]\d{9}$/.test(v) ? "" : "Enter a valid 10-digit mobile number"),
  pincode: (v) => (/^\d{6}$/.test(v) ? "" : "Enter a 6-digit pincode"),
  city: (v) => (v.trim() ? "" : "Enter your city"),
  address: (v) => (v.trim().length < 8 ? "Enter your full address" : ""),
};
