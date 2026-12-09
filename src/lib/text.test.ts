import { expect, test } from "vitest";
import { bare } from "./text";

test("a country loses its article on a button, and only its article", () => {
  expect(bare("la Norvège")).toBe("Norvège");
  expect(bare("l'Italie")).toBe("Italie");
  expect(bare("les Pays-Bas")).toBe("Pays-Bas");
  expect(bare("the Netherlands")).toBe("Netherlands");
  expect(bare("Cuba")).toBe("Cuba");
  expect(bare("Lesotho")).toBe("Lesotho");
});
