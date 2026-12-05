import { act } from "react";
import { describe, expect, it } from "vitest";
import { PausedWrapper, setupDomTest } from "../../__tests__/domHarness.js";
import { M3EProvider } from "../../context/M3EProvider.js";
import { Accordion } from "./Accordion.js";

describe("Accordion", () => {
  const dom = setupDomTest();

  it("renders a single-item Accordion with variant, trailingBadge, and hidden='until-found' panel", () => {
    act(() => {
      dom.root.render(
        <PausedWrapper locale="en-US">
          <Accordion
            variant="outlined"
            items={[
              {
                value: "notes",
                title: "Architecture Notes",
                trailingBadge: <span>New</span>,
                content: "Searchable hidden paragraph",
              },
            ]}
          />
        </PausedWrapper>,
      );
    });

    expect(
      dom.container.querySelector(".m3e-accordion")?.getAttribute("data-variant"),
    ).toBe("outlined");
    expect(dom.container.querySelector(".m3e-accordion__badge")?.textContent).toBe("New");
    const panel = dom.container.querySelector<HTMLElement>(".m3e-accordion__panel");
    expect(panel?.getAttribute("hidden")).toBe("until-found");
    expect(panel?.querySelector(".m3e-accordion__content")?.textContent).toBe(
      "Searchable hidden paragraph",
    );
    act(() => {
      dom.container.querySelector<HTMLButtonElement>(".m3e-accordion__trigger")!.click();
    });
    expect(panel?.hasAttribute("hidden")).toBe(false);
  });

  it("synchronizes Accordion showExpandAll aria-expanded strictly when all items are open", () => {
    act(() => {
      dom.root.render(
        <PausedWrapper locale="en-US">
          <Accordion
            showExpandAll
            defaultValue={["one"]}
            items={[
              { value: "one", title: "Item 1", content: "Body 1" },
              { value: "two", title: "Item 2", content: "Body 2" },
            ]}
          />
        </PausedWrapper>,
      );
    });

    const expandBtn = dom.container.querySelector<HTMLButtonElement>(
      ".m3e-accordion__expand-all",
    );
    expect(expandBtn).not.toBeNull();
    expect(expandBtn!.getAttribute("aria-expanded")).toBe("false");
    expect(expandBtn!.textContent).toBe("Expand all");
    const controlsId = expandBtn!.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();
    expect(dom.container.querySelector(".m3e-accordion")?.id).toBe(controlsId);

    act(() => {
      expandBtn!.click();
    });
    expect(expandBtn!.getAttribute("aria-expanded")).toBe("true");
    expect(expandBtn!.textContent).toBe("Collapse all");

    act(() => {
      expandBtn!.click();
    });
    expect(expandBtn!.getAttribute("aria-expanded")).toBe("false");
    expect(expandBtn!.textContent).toBe("Expand all");
  });

  it("does not synchronously snap Accordion marginBlock to target before spring frames advance", () => {
    act(() => {
      dom.root.render(
        <M3EProvider syncDocumentRoot={false}>
          <Accordion
            items={[
              { value: "one", title: "Item 1", content: "Body 1" },
              { value: "two", title: "Item 2", content: "Body 2" },
            ]}
          />
        </M3EProvider>,
      );
    });

    const firstItem = dom.container.querySelector<HTMLElement>(".m3e-accordion__item")!;
    const trigger = firstItem.querySelector<HTMLButtonElement>(".m3e-accordion__trigger")!;
    expect(parseFloat(firstItem.style.marginBlock)).toBe(0);

    act(() => {
      trigger.click();
    });
    expect(parseFloat(firstItem.style.marginBlock)).toBe(0);
  });

  it("forwards ref and DOM props to the root element", () => {
    const ref = { current: null as HTMLDivElement | null };
    const items = [{ value: "one", title: "Item 1", content: "Body 1" }];
    act(() => {
      dom.root.render(
        <PausedWrapper locale="en-US">
          <Accordion ref={ref} data-testid="acc" items={items} />
        </PausedWrapper>,
      );
    });
    expect(ref.current?.dataset.testid).toBe("acc");
    expect(ref.current?.classList.contains("m3e-accordion")).toBe(true);

    act(() => {
      dom.root.render(
        <PausedWrapper locale="en-US">
          <Accordion ref={ref} data-testid="acc" showExpandAll items={items} />
        </PausedWrapper>,
      );
    });
    expect(ref.current?.classList.contains("m3e-accordion-group")).toBe(true);
    expect(ref.current?.dataset.testid).toBe("acc");
  });
});
