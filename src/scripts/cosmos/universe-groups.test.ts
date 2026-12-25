import { describe, expect, it } from "vitest";
import { universeGroupOf } from "./universe-groups.ts";

describe("the groups on level 6", () => {
  it("sorts the parts by their headings", () => {
    expect(universeGroupOf("Landemerker")).toBe("see");
    expect(universeGroupOf("En perfekt svart kropp")).toBe("see");
    expect(universeGroupOf("Skogen foran kvasarene")).toBe("see");
    expect(universeGroupOf("Et sandkorn på armlengdes avstand")).toBe("see");
    expect(universeGroupOf("Den mørke tidsalderen og de første stjernene")).toBe("see");
    expect(universeGroupOf("Supernovaene som avslørte akselerasjonen")).toBe("see");
    expect(universeGroupOf("Reis bakover i rødforskyvning")).toBe("try");
    expect(universeGroupOf("The future")).toBe("try");
    expect(universeGroupOf("Fjerne galakser ser større ut")).toBe("try");
    expect(universeGroupOf("De tre første minuttene")).toBe("try");
    expect(universeGroupOf("Tiden går saktere der ute")).toBe("try");
    expect(universeGroupOf("Standardlinjalen")).toBe("try");
    expect(universeGroupOf("Inflasjonen og horisontproblemet")).toBe("try");
    expect(universeGroupOf("Flekkene i bakgrunnsstrålingen")).toBe("try");
    expect(universeGroupOf("Hvorfor er natta mørk?")).toBe("history");
    expect(universeGroupOf("Historien")).toBe("history");
    expect(universeGroupOf("Støyen i hornantennen")).toBe("history");
    expect(universeGroupOf("Slik fant vi ut av universet")).toBe("history");
    expect(universeGroupOf("Fakta")).toBe("facts");
    expect(universeGroupOf("Hva universet er laget av, gjennom tiden")).toBe("facts");
    expect(universeGroupOf("Hvor mye vokser rommet hos deg?")).toBe("facts");
    expect(universeGroupOf("Hvor tomt er universet?")).toBe("facts");
    expect(universeGroupOf("Det fjerneste du kan se med øyet")).toBe("facts");
    expect(universeGroupOf("Hvor stort er universet utenfor det vi ser?")).toBe("facts");
  });
});
