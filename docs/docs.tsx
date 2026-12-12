import React, { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";

import AnimateHeight, { Height } from "../src/index";
import Accordion from "./accordion";
import AutoHeight from "./auto-height";

// ------------------ Options

type Option<T> = {
  label: string;
  value: T;
};

type OptionsProps<T> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

const Options = <T,>({ label, options, value, onChange }: OptionsProps<T>) => (
  <div className="options" role="group" aria-label={label}>
    <div className="options-label">{label && <code>{label}</code>}</div>
    <div className="buttons">
      {options.map((option) => (
        <button
          key={option.label}
          className={`btn ${option.value === value ? "btn-selected" : ""}`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

// ------------------ Usage (code is in index.html)

const UsageDemo = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button
        className="btn"
        aria-expanded={isOpen}
        aria-controls="example"
        onClick={() => setIsOpen(!isOpen)}
      >
        Toggle
      </button>
      <AnimateHeight className="demo-usage" id="example" height={isOpen ? "auto" : 0}>
        <div className="demo-content">
          <p>Your content goes here.</p>
        </div>
      </AnimateHeight>
    </div>
  );
};

// ------------------ Kitchen sink

const HEIGHTS: Option<Height>[] = [
  { label: "0", value: 0 },
  { label: "auto", value: "auto" },
  { label: "100px", value: 100 },
  { label: "75%", value: "75%" },
];

const DURATIONS: Option<number>[] = [
  { label: "250ms", value: 250 },
  { label: "500ms", value: 500 },
  { label: "1000ms", value: 1000 },
];

const OPACITY: Option<boolean>[] = [
  { label: "false", value: false },
  { label: "true", value: true },
];

const KitchenSink = () => {
  const [height, setHeight] = useState<Height>("auto");
  const [duration, setDuration] = useState(500);
  const [animateOpacity, setAnimateOpacity] = useState(true);
  const [lastCallback, setLastCallback] = useState("none yet");

  const heightCode = typeof height === "number" ? `${height}` : `"${height}"`;

  return (
    <>
      <h2 id="try-it-out">Try it out</h2>
      <p>Change the height to see it animate.</p>

      <Options label="height" options={HEIGHTS} value={height} onChange={setHeight} />
      <Options label="duration" options={DURATIONS} value={duration} onChange={setDuration} />
      <Options
        label="animateOpacity"
        options={OPACITY}
        value={animateOpacity}
        onChange={setAnimateOpacity}
      />

      <pre className="demo-code">
        {"<"}
        <span className="code-tag">AnimateHeight</span>
        {"\n  "}
        <span className="code-attribute">height</span>={"{"}
        <span className="code-value">{heightCode}</span>
        {"}\n  "}
        <span className="code-attribute">duration</span>={"{"}
        <span className="code-value">{duration}</span>
        {"}\n  "}
        <span className="code-attribute">animateOpacity</span>={"{"}
        <span className="code-value">{String(animateOpacity)}</span>
        {"}\n>"}
      </pre>

      <div className="demo-kitchen-sink-wrapper">
        <AnimateHeight
          className="demo"
          height={height}
          duration={duration}
          animateOpacity={animateOpacity}
          onHeightAnimationStart={(newHeight) =>
            setLastCallback(`onHeightAnimationStart(${JSON.stringify(newHeight)})`)
          }
          onHeightAnimationEnd={(newHeight) =>
            setLastCallback(`onHeightAnimationEnd(${JSON.stringify(newHeight)})`)
          }
        >
          <div className="demo-content">
            <p>
              This box is animated using <code>AnimateHeight</code>. Set the height to{" "}
              <code>auto</code> and it will fit its content, no matter how tall it is.
            </p>
            <p>
              The striped area is the parent element. It is 25rem tall, and percentage heights are
              relative to it.
            </p>
            <p>When height is zero, content is hidden from keyboard and screen readers.</p>
          </div>
        </AnimateHeight>
      </div>

      <p className="callback">
        Last callback: <code>{lastCallback}</code>
      </p>
    </>
  );
};

// ------------------ Auto Height

const AutoHeightDemo = () => {
  const [randomImage, setRandomImage] = useState("https://picsum.photos/600/400");

  return (
    <>
      <h2 id="auto-height">Auto Height</h2>
      <p>
        If you want <code>AnimateHeight</code> to automatically adapt on content change, you can use{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver">ResizeObserver</a>
        .{" "}
        <a href="https://github.com/Stanko/react-animate-height/blob/v3/docs/auto-height.tsx">
          View source
        </a>
        .
      </p>
      <div className="buttons">
        <button
          className="btn"
          onClick={() => {
            setRandomImage(`https://picsum.photos/600/${Math.round(200 + Math.random() * 400)}`);
          }}
        >
          Change image
        </button>
        <button className="btn" onClick={() => setRandomImage("")}>
          Empty
        </button>
      </div>
      <AutoHeight className="demo">
        {randomImage && (
          <div className="demo-content">
            <img src={randomImage} alt="" />
          </div>
        )}
      </AutoHeight>
    </>
  );
};

// ------------------ Accordion

const ACCORDION_ITEMS = [
  {
    title: "Can I animate to auto height?",
    content:
      "Yes, that is what this library is for. Set the height to auto and it will measure the content and animate to it.",
  },
  {
    title: "What happens to the closed content?",
    content:
      "It is hidden when the animation ends, so you can't tab into it and screen readers will skip it.",
  },
  {
    title: "Does it respect reduced motion?",
    content: "Yes. Animations are turned off for people who prefer reduced motion.",
  },
];

const AccordionDemo = () => (
  <>
    <h2 id="accordion">Accordion</h2>
    <p>
      The open item has its height set to <code>auto</code>, others to <code>0</code>.{" "}
      <a href="https://github.com/Stanko/react-animate-height/blob/v3/docs/accordion.tsx">
        View source
      </a>
      .
    </p>
    <Accordion items={ACCORDION_ITEMS} />
  </>
);

// ------------------ Render

const container = document.getElementById("demo") as Element;
const root = createRoot(container);

root.render(
  <StrictMode>
    <UsageDemo />
    <KitchenSink />
    <AutoHeightDemo />
    <AccordionDemo />
  </StrictMode>,
);
