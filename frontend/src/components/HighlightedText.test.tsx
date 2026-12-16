import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HighlightedText } from "./HighlightedText";

describe("HighlightedText", () => {
  it("highlights the full amount and percentage without splitting units", () => {
    const text = "PayU India makes up 71% of Prosus' $5.1 billion unlisted India portfolio";
    const { container } = render(<HighlightedText text={text} />);

    expect(container.textContent).toBe(text);
    expect(
      Array.from(container.querySelectorAll(".text-signal")).map((node) => node.textContent),
    ).toEqual(["71%", "$5.1 billion"]);
  });
});
