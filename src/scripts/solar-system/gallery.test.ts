import { pickItems, sharper } from "./gallery.ts";

const item = (id: string, title: string, description = "") => ({
  data: [{ nasa_id: id, title, description }],
  links: [{ href: `https://images-assets.nasa.gov/image/${id}/${id}~thumb.jpg`, render: "image" }],
});

test("pictures of the world, not drawings or launches, each title once", () => {
  const got = pickItems(
    [
      item("A", "Saturn Polar Jet"),
      item("B", "Cassini orbiting Saturn (Illustration)"),
      item("C", "Saturn Polar Jet"),
      item("D", "KSC-04-S-00310"),
      item("E", "Rings", "An artist's concept of the rings"),
      { data: [{ title: "no id" }] },
      item("F", "Swirling Clouds"),
      item("G", "Saturn Silhouette"),
    ],
    2,
  );
  expect(got.map((f) => f.id)).toEqual(["A", "F"]);
});

test("a sharper picture than the thumbnail", () => {
  expect(sharper("https://x/PIA1/PIA1~thumb.jpg")).toBe("https://x/PIA1/PIA1~small.jpg");
  expect(sharper("https://x/PIA1/PIA1~medium.jpg")).toBe("https://x/PIA1/PIA1~medium.jpg");
});
