import { useState } from "react";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { PausedWrapper, setupDomTest } from "../../__tests__/domHarness.js";
import { M3EProvider } from "../../context/M3EProvider.js";
import { Checkbox } from "../Checkbox/Checkbox.js";
import { ColorPickerField } from "../ColorPicker/ColorPicker.js";
import { DatePickerField } from "../DatePicker/DatePicker.js";
import { Radio, RadioGroup } from "../RadioGroup/RadioGroup.js";
import { Slider } from "../Slider/Slider.js";
import { Switch } from "../Switch/Switch.js";
import { TextField } from "../TextField/TextField.js";
import { TimePickerField } from "../TimePicker/TimePicker.js";
import { Fieldset, Form } from "./Form.js";

describe("Form & Fieldset", () => {
  const dom = setupDomTest();

  it("validates disabled and out-of-bounds dates again when restrictions change", async () => {
    const submit = vi.fn();
    const render = (minDate: string, disableEnd: boolean) => (
      <M3EProvider syncDocumentRoot={false}>
        <Form onFormSubmit={submit}>
          <DatePickerField name="day" defaultValue="2026-05-10" minDate={minDate} required />
          <DatePickerField
            name="trip"
            mode="range"
            defaultValue={{ start: "2026-05-10", end: "2026-05-13" }}
            isDateDisabled={(iso) => disableEnd && iso === "2026-05-13"}
          />
          <button type="submit">Save</button>
        </Form>
      </M3EProvider>
    );
    for (const [minDate, disableEnd] of [
      ["2026-05-11", false],
      ["2026-05-10", true],
      ["2026-05-10", false],
    ] as const) {
      await act(async () => dom.root.render(render(minDate, disableEnd)));
      await act(async () => {
        dom.container.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      });
      expect(submit).toHaveBeenCalledTimes(minDate === "2026-05-10" && !disableEnd ? 1 : 0);
    }
  });

  it("keeps canceled edits and restores native and submitted values on reset", async () => {
    const submit = vi.fn();
    let cancel = true;
    await act(async () => {
      dom.root.render(
        <M3EProvider syncDocumentRoot={false}>
          <Form onFormSubmit={submit} onReset={(event) => { if (cancel) event.preventDefault(); }}>
            <Checkbox name="active" aria-label="Active" />
            <RadioGroup name="plan" defaultValue="a">
              <Radio value="a" aria-label="A" />
              <Radio value="b" aria-label="B" />
            </RadioGroup>
            <Slider name="volume" defaultValue={20} showValue />
            <button type="submit">Save</button>
          </Form>
        </M3EProvider>,
      );
    });
    const form = dom.container.querySelector("form")!;
    await act(async () => {
      form.querySelector<HTMLElement>('[role="checkbox"]')!.click();
      form.querySelectorAll<HTMLElement>('[role="radio"]')[1]!.click();
      form.querySelector('input[type="range"]')!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
    });
    const reset = async () => {
      await act(async () => {
        form.reset();
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    };
    await reset();
    expect(form.querySelector('[role="checkbox"]')?.getAttribute("aria-checked")).toBe("true");
    expect(form.querySelectorAll('[role="radio"]')[1]?.getAttribute("aria-checked")).toBe("true");
    expect(form.querySelector(".m3e-slider__value")?.textContent).toBe("21");
    cancel = false;
    await reset();
    expect(new FormData(form).get("plan")).toBe("a");
    expect(form.querySelectorAll('[role="radio"]')[0]?.getAttribute("aria-checked")).toBe("true");
    expect(form.querySelector(".m3e-slider__value")?.textContent).toBe("20");
    await act(async () => {
      form.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    });
    expect(submit.mock.calls[0]?.[0]).toEqual({ active: false, plan: "a", volume: 20 });
  });

  it("passes every named m3eui control to onFormSubmit", async () => {
    const onFormSubmit = vi.fn();
    await act(async () => {
      dom.root.render(
        <M3EProvider syncDocumentRoot={false}>
          <Form onFormSubmit={onFormSubmit}>
            <TextField label="Title" name="title" defaultValue="Launch" />
            <Switch label="Notify" name="notify" defaultChecked />
            <Checkbox label="Terms" name="terms" defaultChecked />
            <RadioGroup name="plan" defaultValue="pro" aria-label="Plan">
              <Radio value="free" label="Free" />
              <Radio value="pro" label="Pro" />
            </RadioGroup>
            <Slider name="volume" defaultValue={40} aria-label="Volume" />
            <DatePickerField label="Date" name="date" defaultValue="2026-11-16" />
            <DatePickerField
              mode="range"
              label="Range"
              name="range"
              defaultValue={{ start: "2026-11-16", end: "2026-11-20" }}
            />
            <TimePickerField label="Time" name="time" defaultValue="14:30" />
            <ColorPickerField label="Color" name="color" defaultValue="#6750A4" />
            <button type="submit">Save</button>
          </Form>
        </M3EProvider>,
      );
    });

    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    });

    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({
      title: "Launch",
      notify: true,
      terms: true,
      plan: "pro",
      volume: 40,
      date: "2026-11-16",
      range: "2026-11-16/2026-11-20",
      time: "14:30",
      color: "#6750A4",
    });
  });

  it("blocks submit when a required checkbox is unchecked", async () => {
    const onFormSubmit = vi.fn();
    await act(async () => {
      dom.root.render(
        <M3EProvider syncDocumentRoot={false}>
          <Form onFormSubmit={onFormSubmit}>
            <Checkbox label="Terms" name="terms" required />
            <button type="submit">Save</button>
          </Form>
        </M3EProvider>,
      );
    });
    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    });
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  it("renders error summary, Fieldset legend, and propagates disabled state to controls", () => {
    act(() => {
      dom.root.render(
        <PausedWrapper locale="zh-CN">
          <Form errors={{ username: "该用户名已被注册" }} showErrorSummary>
            <Fieldset legend="账号安全配置" description="管理登录凭据" disabled>
              <TextField id="fs-input" label="Name" />
              <Switch label="Alerts" />
              <Slider label="Volume" defaultValue={40} />
              <input name="username" defaultValue="m3e" />
            </Fieldset>
          </Form>
        </PausedWrapper>,
      );
    });

    const fieldset = dom.container.querySelector("fieldset.m3e-fieldset")!;
    expect(fieldset.firstElementChild?.tagName.toLowerCase()).toBe("legend");
    expect(dom.container.querySelector('[role="alert"]')?.textContent).toContain("该用户名已被注册");
    expect(dom.container.querySelector<HTMLInputElement>("#fs-input")?.disabled).toBe(true);
    expect(
      dom.container.querySelector(".m3e-fieldset .m3e-switch")?.hasAttribute("data-disabled"),
    ).toBe(true);
  });

  it("blocks Form submission on empty required DatePickerField, TimePickerField, ColorPickerField and partial DatePickerField range, focuses trigger, and recovers after selection", async () => {
    const onFormSubmit = vi.fn();

    function RequiredPickersHarness() {
      const [dateVal, setDateVal] = useState("");
      const [rangeVal, setRangeVal] = useState({ start: "", end: "" });
      const [timeVal, setTimeVal] = useState("");
      const [colorVal, setColorVal] = useState("");
      return (
        <M3EProvider syncDocumentRoot={false} locale="en-US">
          <button
            type="button"
            id="fill-required-pickers"
            onClick={() => {
              setDateVal("2026-11-18");
              setRangeVal({ start: "2026-11-18", end: "2026-11-20" });
              setTimeVal("10:15");
              setColorVal("#0B6B58");
            }}
          >
            Fill
          </button>
          <button
            type="button"
            id="set-partial-range"
            onClick={() => {
              setDateVal("2026-11-18");
              setRangeVal({ start: "2026-11-18", end: "" });
              setTimeVal("10:15");
              setColorVal("#0B6B58");
            }}
          >
            Partial
          </button>
          <Form onFormSubmit={onFormSubmit}>
            <DatePickerField
              id="req-date"
              label="Launch Date"
              name="launchDate"
              required
              value={dateVal}
              onValueChange={setDateVal}
            />
            <DatePickerField
              id="req-range"
              mode="range"
              label="Release Window"
              name="releaseWindow"
              required
              value={rangeVal}
              onValueChange={setRangeVal}
            />
            <TimePickerField
              id="req-time"
              label="Launch Time"
              name="launchTime"
              required
              value={timeVal}
              onValueChange={setTimeVal}
            />
            <ColorPickerField
              id="req-color"
              label="Brand Color"
              name="brandColor"
              required
              value={colorVal}
              onValueChange={setColorVal}
            />
            <button type="submit">Submit</button>
          </Form>
        </M3EProvider>
      );
    }

    await act(async () => {
      dom.root.render(<RequiredPickersHarness />);
    });

    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    });

    expect(onFormSubmit).not.toHaveBeenCalled();

    const dateTrigger = dom.container.querySelector<HTMLButtonElement>("#req-date")!;
    expect(dateTrigger.getAttribute("aria-required")).toBe("true");
    expect(dateTrigger.getAttribute("aria-invalid")).toBe("true");
    expect(dateTrigger.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.activeElement).toBe(dateTrigger);
    expect(dom.container.querySelectorAll('[role="alert"].m3e-field__error').length).toBe(4);

    // Partial date range alone must still block submit
    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>("#set-partial-range")!.click();
    });
    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    });
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(
      dom.container.querySelector("#req-range")?.getAttribute("aria-invalid"),
    ).toBe("true");

    // Populate all 4 pickers cleanly -> error clears & submit succeeds
    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>("#fill-required-pickers")!.click();
    });
    await act(async () => {
      dom.container.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    });
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({
      launchDate: "2026-11-18",
      releaseWindow: "2026-11-18/2026-11-20",
      launchTime: "10:15",
      brandColor: "#0B6B58",
    });
  });

  it("forwards refs to Form and Fieldset", () => {
    let formEl: HTMLFormElement | null = null;
    let fieldsetEl: HTMLFieldSetElement | null = null;

    act(() => {
      dom.root.render(
        <M3EProvider syncDocumentRoot={false}>
          <Form
            ref={(el) => {
              formEl = el;
            }}
          >
            <Fieldset
              ref={(el) => {
                fieldsetEl = el;
              }}
              legend="Account"
              description="Credentials"
              data-testid="account"
              aria-describedby="external"
            >
              <span>Child</span>
            </Fieldset>
          </Form>
        </M3EProvider>,
      );
    });

    expect(formEl).toBeInstanceOf(HTMLFormElement);
    expect(fieldsetEl).toBeInstanceOf(HTMLFieldSetElement);
    const fieldset = fieldsetEl as unknown as HTMLFieldSetElement;
    expect(fieldset.dataset.testid).toBe("account");
    const [external, descId] = fieldset.getAttribute("aria-describedby")!.split(" ");
    expect(external).toBe("external");
    expect(document.getElementById(descId!)?.textContent).toBe("Credentials");
  });
});
