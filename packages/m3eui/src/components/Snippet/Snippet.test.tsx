import * as React from "react";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { PausedWrapper, setupDomTest } from "../../__tests__/domHarness.js";
import { CopyButton, Snippet } from "./Snippet.js";

describe("Snippet & CopyButton", () => {
  const dom = setupDomTest();

  it("copies Snippet code and surfaces data-error + onCopyError on clipboard failure", async () => {
    const snippetRef = React.createRef<HTMLDivElement>();
    let copiedSnippet = "";
    act(() => {
      dom.root.render(
        <PausedWrapper locale="zh-CN">
          <Snippet
            ref={snippetRef}
            data-testid="snip"
            code="npx m3eui init"
            onCopy={(val) => {
              copiedSnippet = val;
            }}
          />
        </PausedWrapper>,
      );
    });

    expect(snippetRef.current).toBe(dom.container.querySelector(".m3e-snippet"));
    expect(snippetRef.current?.dataset.testid).toBe("snip");
    const snippetCopyBtn = dom.container.querySelector<HTMLButtonElement>(
      ".m3e-snippet .m3e-copy-button",
    );
    await act(async () => {
      snippetCopyBtn?.click();
    });
    expect(copiedSnippet).toBe("npx m3eui init");

    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Clipboard denied")),
      },
      configurable: true,
    });
    const onCopyError = vi.fn();

    try {
      act(() => {
        dom.root.render(
          <PausedWrapper locale="en-US">
            <CopyButton value="secret" onCopyError={onCopyError} />
          </PausedWrapper>,
        );
      });

      const copyBtn = dom.container.querySelector<HTMLButtonElement>(
        ".m3e-copy-button",
      )!;
      await act(async () => {
        copyBtn.click();
      });
      expect(copyBtn.hasAttribute("data-error")).toBe(true);
      expect(onCopyError).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, "clipboard", {
        value: originalClipboard,
        configurable: true,
      });
    }
  });

  it("forwards CopyButton ref/props and announces the copied state outside the button", async () => {
    const ref = React.createRef<HTMLButtonElement>();
    act(() => {
      dom.root.render(
        <PausedWrapper locale="en-US">
          <CopyButton ref={ref} data-testid="copy" value="x" />
        </PausedWrapper>,
      );
    });
    expect(ref.current?.dataset.testid).toBe("copy");
    const status = dom.container.querySelector('[role="status"]')!;
    expect(ref.current!.contains(status)).toBe(false);
    expect(status.textContent).toBe("");
    await act(async () => {
      ref.current!.click();
    });
    expect(status.textContent).toBe("Copied");
  });
});
