import { duplicateOrderItem, type OrderItem } from "../autoplan";

const original: OrderItem = {
  id: "original",
  name: "দুই পাশের কার্ড",
  size: "",
  w: "3.5",
  h: "2",
  qty: "500",
  colors: "4",
  back: "4",
  sides: "2",
  extras: [{ id: "lamination", label: "লেমিনেশন", amount: "250" }],
};

const copy = duplicateOrderItem(original);

if (copy.id === original.id) throw new Error("Copied Auto Gang product must have its own id");
if (copy.name !== original.name || copy.w !== original.w || copy.h !== original.h || copy.qty !== original.qty || copy.colors !== original.colors || copy.back !== original.back || copy.sides !== original.sides) {
  throw new Error("Copied Auto Gang product must preserve all printing details");
}
if (copy.extras?.[0]?.id === original.extras?.[0]?.id) throw new Error("Copied own-cost lines must have independent ids");

if (copy.extras?.[0]) copy.extras[0].label = "বদলানো খরচ";
if (original.extras?.[0]?.label !== "লেমিনেশন") throw new Error("Editing copied own costs must not change the original product");

console.log("Auto Gang product copy test passed");