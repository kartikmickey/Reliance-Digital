jest.mock("../api/products", () => ({ fetchCatalog: jest.fn() }));
import { parseIntent, retrieve } from "./assistant";

const brands = ["HP", "Samsung", "Dell"];
const catalog = [
  { id: 1, category: "Laptop", brand: "HP", price: 45000, save: 20, name: "HP i5 8GB SSD", keyfeatures: [] },
  { id: 2, category: "Laptop", brand: "Dell", price: 70000, save: 10, name: "Dell i7 gaming RTX", keyfeatures: [] },
  { id: 3, category: "Mobile", brand: "Samsung", price: 15000, save: 30, name: "Galaxy", keyfeatures: [] },
];

test("parses category, budget with k suffix and brand", () => {
  const i = parseIntent("Samsung phone under 20k", brands);
  expect(i).toMatchObject({ category: "Mobile", maxPrice: 20000, brand: "Samsung" });
});

test("parses rupee symbol, commas and use-case", () => {
  const i = parseIntent("best laptop below ₹50,000 for students", brands);
  expect(i).toMatchObject({ category: "Laptop", maxPrice: 50000, useCase: "student", best: true });
});

test("parses ranges and lakh", () => {
  expect(parseIntent("tv between 20000 and 40000", brands)).toMatchObject({ category: "TV", minPrice: 20000, maxPrice: 40000 });
  expect(parseIntent("laptop under 1 lakh", brands).maxPrice).toBe(100000);
});

test("retrieve respects budget and category", () => {
  const picks = retrieve(catalog, parseIntent("laptop under 50000", brands));
  expect(picks.map((p) => p.id)).toEqual([1]);
});
