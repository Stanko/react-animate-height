import React, { StrictMode, useState, useRef } from "react";
import { createRoot } from "react-dom/client";

import AnimateHeight, { Height } from "../src/index";
import AutoHeight from "./auto-height";

type DemoContentProps = {
  name: string;
};

const DemoContent = ({ name }: DemoContentProps) => {
  return (
    <div className="demo-content">
      <p>
        It looked serious, but we in California, like everywhere else, were not alarmed. We were
        sure that the bacteriologists would find a way to overcome this new germ, just as they had
        overcome other germs in the past. But the trouble was the astonishing quickness with which
        this germ destroyed human beings, and the fact that it inevitably killed any human body it
        entered. No one ever recovered. There was the old Asiatic cholera, when you might eat dinner
        with a well man in the evening, and the next morning, if you got up early enough, you would
        see him being hauled by your window in the death-cart. But this new plague was quicker than
        that&mdash;much quicker.
      </p>
      <input
        type="text"
        placeholder="Focus test"
        onFocus={() => console.log(`Input in "${name}" demo focused`)}
      />
      <p>
        From the moment of the first signs of it, a man would be dead in an hour. Some lasted for
        several hours. Many died within ten or fifteen minutes of the appearance of the first signs.
      </p>
      <p>
        The heart began to beat faster and the heat of the body to increase. Then came the scarlet
        rash, spreading like wildfire over the face and body. Most persons never noticed the
        increase in heat and heart-beat, and the first they knew was when the scarlet rash came out.
        Usually, they had convulsions at the time of the appearance of the rash. But these
        convulsions did not last long and were not very severe. If one lived through them, he became
        perfectly quiet, and only did he feel a numbness swiftly creeping up his body from the feet.
        The heels became numb first, then the legs, and hips, and when the numbness reached as high
        as his heart he died. They did not rave or sleep. Their minds always remained cool and calm
        up to the moment their heart numbed and stopped. And another strange thing was the rapidity
        of decomposition. No sooner was a person dead than the body seemed to fall to pieces, to fly
        apart, to melt away even as you looked at it. That was one of the reasons the plague spread
        so rapidly. All the billions of germs in a corpse were so immediately released.
      </p>
    </div>
  );
};

const Example = () => {
  const [height1, setHeight1] = useState<Height>(0);
  const [height2, setHeight2] = useState<Height>("auto");
  const [height3, setHeight3] = useState<Height>("auto");
  const [delay, setDelay] = useState<number>(0);
  const wrapper = useRef<HTMLDivElement | null>(null);
  const content = useRef<HTMLDivElement | null>(null);
  const [randomImage, setRandomImage] = useState("https://picsum.photos/600/600");

  const options: Height[] = [0, 100, 200, 300, "auto"];
  const delays: number[] = [0, 300, 600, 1000];

  return (
    <div>
      {/* ---------- START CLOSED ---------- */}
      <h3 id="demo-start-closed">
        Starting height <code>0</code>
      </h3>
      <p>
        Current Height: <b>{height1 !== null ? height1 : "null"}</b>
      </p>
      <p>Set height to:</p>
      <div className="buttons">
        {options.map((option) => {
          const isActive = height1 === option;
          return (
            <button
              key={option}
              className={`btn ${isActive ? "btn-selected" : ""}`}
              onClick={() => setHeight1(option)}
            >
              {option}
            </button>
          );
        })}
      </div>
      <AnimateHeight
        height={height1}
        className="demo demo-start-closed"
        ref={wrapper}
        contentRef={content}
      >
        <DemoContent name="start closed" />
      </AnimateHeight>

      {/* ---------- START OPEN ---------- */}
      <h3 id="demo-start-open">
        Starting height <code>auto</code>
      </h3>
      <p>
        For this example, duration is set to 500ms. If you open up the console, you&apos;ll see{" "}
        <code>onHeightAnimationEnd</code> and
        <code>onHeightAnimationStart</code> callbacks. Also, <code>animateOpacity</code> is set to
        true.
      </p>
      <p>
        Current Height: <b>{height1 !== null ? height2 : "null"}</b>
      </p>
      <p>Set height to:</p>
      <div className="buttons">
        {options.map((option) => {
          const isActive = height2 === option;
          return (
            <button
              key={option}
              className={`btn ${isActive ? "btn-selected" : ""}`}
              onClick={() => setHeight2(option)}
            >
              {option}
            </button>
          );
        })}
      </div>
      <AnimateHeight
        height={height2}
        duration={500}
        onHeightAnimationEnd={(newHeight) => {
          console.log("AnimateHeight - animation ended, new height: ", newHeight);
        }}
        onHeightAnimationStart={(newHeight) => {
          console.log("AnimateHeight - animation started, new height: ", newHeight);
        }}
        className="demo demo-start-open"
        animateOpacity
      >
        <DemoContent name="start open" />
      </AnimateHeight>

      {/* ---------- AUTO HEIGHT ---------- */}
      <h3 id="demo-auto-height">Auto height</h3>
      <p>
        If you want <code>AnimateHeight</code> to automatically adapt on content change, you can use{" "}
        <a href="https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver">ResizeObserver</a>
        . You can find the code for this example{" "}
        <a href="https://github.com/Stanko/react-animate-height/blob/v3/docs/auto-height.tsx">
          here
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
        <button
          className="btn"
          onClick={() => {
            setRandomImage("");
          }}
        >
          Empty
        </button>
      </div>
      <AutoHeight className="demo">
        <div className="demo-auto-height-content">
          {randomImage && (
            <div>
              <img src={randomImage} alt="" />
            </div>
          )}
        </div>
      </AutoHeight>

      {/* ---------- TRANSITION DELAY ---------- */}
      <h3 id="demo-delay">With transition delay</h3>
      <p>
        Here you can see <code>delay</code> prop in action. Parent&apos;s div height is set to
        500px.
      </p>
      <p>
        Current Height: <b>{height3}</b>
        <br />
        Current Delay: <b>{delay}</b>
      </p>
      <p>Set delay to:</p>
      <div className="buttons">
        {delays.map((option) => {
          return (
            <button
              key={option}
              className={`btn ${delay === option ? "btn-selected" : ""}`}
              onClick={() => setDelay(option)}
            >
              {option}
            </button>
          );
        })}
      </div>
      <p>Set height to:</p>
      <div className="buttons">
        {options.map((option) => {
          const isActive = height3 === option;
          return (
            <button
              key={option}
              className={`btn ${isActive ? "btn-selected" : ""}`}
              onClick={() => setHeight3(option)}
            >
              {option}
            </button>
          );
        })}
        <br />
        <button
          className={`btn ${height3 === "50%" ? "btn-selected" : ""}`}
          onClick={() => setHeight3("50%")}
        >
          50% of the parent's height
        </button>
        <button
          className={`btn ${height3 === "100%" ? "btn-selected" : ""}`}
          onClick={() => setHeight3("100%")}
        >
          100% of the parent's height
        </button>
      </div>
      <div className="demo-delay-wrapper">
        <AnimateHeight
          height={height3}
          delay={delay}
          duration={500}
          className="demo demo-delay"
          onHeightAnimationEnd={(newHeight) => {
            console.log("AnimateHeight - animation ended, new height: ", newHeight);
          }}
          onHeightAnimationStart={(newHeight) => {
            console.log("AnimateHeight - animation started, new height: ", newHeight);
          }}
        >
          <div className="demo-content">
            <p>
              It looked serious, but we in California, like everywhere else, were not alarmed. We
              were sure that the bacteriologists would find a way to overcome this new germ, just as
              they had overcome other germs in the past. But the trouble was the astonishing
              quickness with which this germ destroyed human beings, and the fact that it inevitably
              killed any human body it entered. No one ever recovered. There was the old Asiatic
              cholera, when you might eat dinner with a well man in the evening, and the next
              morning, if you got up early enough, you would see him being hauled by your window in
              the death-cart. But this new plague was quicker than that&mdash;much quicker.
            </p>
          </div>
        </AnimateHeight>
      </div>
    </div>
  );
};

const container = document.getElementById("demo") as Element;
const root = createRoot(container);

root.render(
  <StrictMode>
    <Example />
  </StrictMode>,
);
