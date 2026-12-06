import { getDoc } from "firebase/firestore";
import { validateCoupon } from "./coupons";

jest.mock("firebase/firestore", () => ({ doc: jest.fn(), getDoc: jest.fn() }));
jest.mock("./firebase", () => ({ db: {}, useFirebase: true }));

const coupon = (data) => getDoc.mockResolvedValue({ exists: () => Boolean(data), data: () => data });

test("percent coupon respects the max discount", async () => {
  coupon({ type: "percent", value: 10, maxDiscount: 500, minOrder: 0, active: true });
  expect(await validateCoupon("save10", 20000)).toMatchObject({ code: "SAVE10", amount: 500 });
});

test("flat coupon never exceeds the subtotal", async () => {
  coupon({ type: "flat", value: 1000, active: true });
  expect((await validateCoupon("FLAT", 600)).amount).toBe(600);
});

test("rejects unknown, inactive and below-minimum coupons", async () => {
  coupon(null);
  await expect(validateCoupon("NOPE", 1000)).rejects.toThrow("isn't valid");
  coupon({ type: "flat", value: 100, active: false });
  await expect(validateCoupon("OFF", 1000)).rejects.toThrow("isn't valid");
  coupon({ type: "flat", value: 100, minOrder: 5000, active: true });
  await expect(validateCoupon("BIG", 1000)).rejects.toThrow("5000");
});
