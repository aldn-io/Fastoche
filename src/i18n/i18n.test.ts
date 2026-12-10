import { expect, test } from "vitest";
import { bare, COPY } from ".";

test("a country loses its article on a button, and only its article", () => {
  expect(bare("la Norvège")).toBe("Norvège");
  expect(bare("l'Italie")).toBe("Italie");
  expect(bare("les Pays-Bas")).toBe("Pays-Bas");
  expect(bare("the Netherlands")).toBe("Netherlands");
  expect(bare("Cuba")).toBe("Cuba");
  expect(bare("Lesotho")).toBe("Lesotho");
});

test("« Au tour » elides before a vowel", () => {
  expect(COPY.fr.turnOf("Alice")).toBe("Au tour d'Alice");
  expect(COPY.fr.turnOf("Émile")).toBe("Au tour d'Émile");
  expect(COPY.fr.turnOf("Bob")).toBe("Au tour de Bob");
});

test("both languages list things the same way", () => {
  expect(COPY.fr.list(["a", "b", "c"])).toBe("a, b et c");
  expect(COPY.en.list(["a"])).toBe("a");
});
