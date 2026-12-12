import React, { CSSProperties, useEffect, useRef, useState } from "react";

// ------------------ Types

export type Height = "auto" | number | `${number}%`;
type Timeout = ReturnType<typeof setTimeout>;
type Overflow = "auto" | "visible" | "hidden" | undefined;
type AnimationStateClasses = {
  animating: string;
  animatingUp: string;
  animatingDown: string;
  animatingToHeightZero: string;
  animatingToHeightAuto: string;
  animatingToHeightSpecific: string;
  static: string;
  staticHeightZero: string;
  staticHeightAuto: string;
  staticHeightSpecific: string;
};

// ------------------ Helpers

function isNumber(n: string) {
  const number = parseFloat(n);
  return !isNaN(number) && isFinite(number);
}

function isPercentage(height: Height) {
  // Percentage height
  return (
    typeof height === "string" &&
    height[height.length - 1] === "%" &&
    isNumber(height.substring(0, height.length - 1))
  );
}

function normalizeHeight(height: Height): Height {
  if (height === "auto") {
    return "auto";
  }

  // Convert zero and negative values to 0

  if (typeof height === "number") {
    return Math.max(height, 0);
  }

  if (isPercentage(height)) {
    return parseFloat(height) <= 0 ? 0 : height;
  }

  // With correctly typed props, method will never get here
  return height;
}

// Returns the direction or 0 when it is unknown (pixels and percentages can't be compared)
// "auto" is compared using the content height, and is considered to be taller than any percentage
function getDirection(from: Height, to: Height, contentHeight: number) {
  if (from === "auto") {
    return typeof to === "number" ? to - contentHeight : -1;
  }
  if (to === "auto") {
    return typeof from === "number" ? contentHeight - from : 1;
  }
  if (from !== 0 && to !== 0 && typeof from !== typeof to) {
    return 0;
  }
  return parseFloat(String(to)) - parseFloat(String(from));
}

const ANIMATION_STATE_CLASSES: AnimationStateClasses = {
  animating: "rah-animating",
  animatingUp: "rah-animating--up",
  animatingDown: "rah-animating--down",
  animatingToHeightZero: "rah-animating--to-height-zero",
  animatingToHeightAuto: "rah-animating--to-height-auto",
  animatingToHeightSpecific: "rah-animating--to-height-specific",
  static: "rah-static",
  staticHeightZero: "rah-static--height-zero",
  staticHeightAuto: "rah-static--height-auto",
  staticHeightSpecific: "rah-static--height-specific",
};

function getStaticStateClasses(animationStateClasses: AnimationStateClasses, height: Height) {
  return [
    animationStateClasses.static,
    height === 0 && animationStateClasses.staticHeightZero,
    height !== 0 && height !== "auto" && animationStateClasses.staticHeightSpecific,
    height === "auto" && animationStateClasses.staticHeightAuto,
  ]
    .filter((v) => v)
    .join(" ");
}

// ------------------ Component

const propsToOmitFromDiv: (keyof AnimateHeightProps)[] = [
  "animateOpacity",
  "animationStateClasses",
  "applyInlineTransitions",
  "children",
  "className",
  "contentClassName",
  "contentRef",
  "delay",
  "duration",
  "easing",
  "height",
  "onHeightAnimationEnd",
  "onHeightAnimationStart",
  "style",
  "disableDisplayNone",
];

// display and height are set by the component itself, therefore ignored
type OmitCSSProperties = "display" | "height";

export interface AnimateHeightProps extends React.HTMLAttributes<HTMLDivElement> {
  animateOpacity?: boolean;
  animationStateClasses?: Partial<AnimationStateClasses>;
  applyInlineTransitions?: boolean;
  contentClassName?: string;
  contentRef?: React.MutableRefObject<HTMLDivElement | null>;
  delay?: number;
  disableDisplayNone?: boolean;
  duration?: number;
  easing?: string;
  height: Height;
  onHeightAnimationEnd?: (newHeight: Height) => any;
  onHeightAnimationStart?: (newHeight: Height) => any;
  style?: Omit<CSSProperties, OmitCSSProperties>;
}

const AnimateHeight = React.forwardRef<HTMLDivElement, AnimateHeightProps>(
  (componentProps, ref) => {
    const {
      animateOpacity = false,
      animationStateClasses = {},
      applyInlineTransitions = true,
      children,
      className = "",
      contentClassName,
      delay: userDelay = 0,
      disableDisplayNone = false,
      duration: userDuration = 500,
      easing = "ease",
      height: userHeight,
      onHeightAnimationEnd,
      onHeightAnimationStart,
      style,
      contentRef,
    } = componentProps;

    const divProps = { ...componentProps };
    propsToOmitFromDiv.forEach((propKey) => {
      delete divProps[propKey];
    });

    // ------------------ Initialization
    const height = normalizeHeight(userHeight);
    const prevHeight = useRef<Height>(height);
    const contentElement = useRef<HTMLDivElement | null>(null);

    const animationClassesTimeoutID = useRef<Timeout>(undefined);
    const timeoutID = useRef<Timeout>(undefined);

    const stateClasses = useRef<AnimationStateClasses>({
      ...ANIMATION_STATE_CLASSES,
      ...animationStateClasses,
    });

    const isBrowser = typeof window !== "undefined";

    const prefersReducedMotion = useRef<boolean>(
      isBrowser && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion)").matches
        : false,
    );

    const delay = prefersReducedMotion.current ? 0 : userDelay;
    const duration = prefersReducedMotion.current ? 0 : userDuration;

    const isFixedHeight = typeof height === "number" || isPercentage(height);
    const initOverflow: Overflow = isFixedHeight ? "hidden" : undefined;

    const [currentHeight, setCurrentHeight] = useState<Height>(height);
    const [overflow, setOverflow] = useState<Overflow>(initOverflow);
    const [useTransitions, setUseTransitions] = useState<boolean>(false);
    const [animationStateClassNames, setAnimationStateClassNames] = useState<string>(
      getStaticStateClasses(stateClasses.current, height),
    );

    // ------------------ Height update
    useEffect(() => {
      if (height !== prevHeight.current && contentElement.current) {
        // Show content before animation starts, it has to be visible to be measured
        contentElement.current.style.display = "";

        // Cache content height
        contentElement.current.style.overflow = "hidden";
        const contentHeight = contentElement.current.offsetHeight;
        contentElement.current.style.overflow = "";

        // set total animation time
        const totalDuration = duration + delay;

        let newHeight: Height;
        let timeoutHeight: Height;
        let timeoutOverflow: Overflow = "hidden";

        const isCurrentHeightAuto = prevHeight.current === "auto";

        if (isFixedHeight) {
          newHeight = height;
          timeoutHeight = height;
        } else {
          // If not, animate to content height
          // and then reset to auto
          newHeight = contentHeight; // TODO solve contentHeight = 0
          timeoutHeight = "auto";
          timeoutOverflow = undefined;
        }

        if (isCurrentHeightAuto) {
          // This is the height to be animated to
          timeoutHeight = newHeight;

          // If previous height was 'auto'
          // set starting height explicitly to be able to use transition
          newHeight = contentHeight;
        }

        const direction = getDirection(prevHeight.current, height, contentHeight);

        // Animation classes
        const newAnimationStateClassNames = [
          stateClasses.current.animating,
          direction < 0 && stateClasses.current.animatingUp,
          direction > 0 && stateClasses.current.animatingDown,
          timeoutHeight === 0 && stateClasses.current.animatingToHeightZero,
          timeoutHeight === "auto" && stateClasses.current.animatingToHeightAuto,
          timeoutHeight !== 0 &&
            timeoutHeight !== "auto" &&
            stateClasses.current.animatingToHeightSpecific,
        ]
          .filter((v) => v)
          .join(" ");

        // Animation classes to be put after animation is complete
        const timeoutAnimationStateClasses = getStaticStateClasses(
          stateClasses.current,
          timeoutHeight,
        );

        // Set starting height and animating classes
        // When animating from 'auto' we first need to set fixed height
        // that change should be animated
        setCurrentHeight(newHeight);
        setOverflow("hidden");
        setUseTransitions(true);
        setAnimationStateClassNames(newAnimationStateClassNames);

        // Clear timeouts
        clearTimeout(timeoutID.current);
        clearTimeout(animationClassesTimeoutID.current);

        if (isCurrentHeightAuto) {
          // When animating from 'auto' we use a short timeout to start animation
          // after setting fixed height above

          // Short timeout to allow rendering of the initial animation state first
          timeoutID.current = setTimeout(() => {
            setCurrentHeight(timeoutHeight);
            setOverflow(timeoutOverflow);

            // ANIMATION STARTS, run a callback if it exists
            onHeightAnimationStart?.(timeoutHeight);

            // Set static classes and remove transitions when animation ends
            animationClassesTimeoutID.current = setTimeout(() => {
              setUseTransitions(false);
              setAnimationStateClassNames(timeoutAnimationStateClasses);

              // ANIMATION ENDS, run a callback if it exists
              onHeightAnimationEnd?.(timeoutHeight);
            }, totalDuration);
          }, 50);
        } else {
          // ANIMATION STARTS, run a callback if it exists
          onHeightAnimationStart?.(newHeight);

          // Set end height, classes and remove transitions when animation is complete
          timeoutID.current = setTimeout(() => {
            setCurrentHeight(timeoutHeight);
            setOverflow(timeoutOverflow);
            setUseTransitions(false);
            setAnimationStateClassNames(timeoutAnimationStateClasses);

            // ANIMATION ENDS, run a callback if it exists
            onHeightAnimationEnd?.(newHeight);
          }, totalDuration);
        }
      } else {
        // Effect can re-run without height being changed (when <Activity> is shown again)
        // Skip to the end of the interrupted animation, on mount state is already correct
        setCurrentHeight(height);
        setOverflow(initOverflow);
        setUseTransitions(false);
        setAnimationStateClassNames(getStaticStateClasses(stateClasses.current, height));
      }

      prevHeight.current = height;

      return () => {
        clearTimeout(timeoutID.current);
        clearTimeout(animationClassesTimeoutID.current);
      };

      // This should be explicitly run only on height change
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [height]);

    // ------------------ Render

    const componentStyle: CSSProperties = {
      ...style,
      height: currentHeight,
      overflow: overflow || style?.overflow,
    };

    if (useTransitions && applyInlineTransitions) {
      componentStyle.transition = `height ${duration}ms ${easing} ${delay}ms`;

      // Include transition passed through styles
      if (style?.transition) {
        componentStyle.transition = `${style.transition}, ${componentStyle.transition}`;
      }

      // Add webkit vendor prefix still used by opera, blackberry...
      componentStyle.WebkitTransition = componentStyle.transition;
    }

    const contentStyle: CSSProperties = {};

    // Hide content if height is 0 (to prevent tabbing into it)
    // If it is animating, content will be hidden when animation ends
    if (currentHeight === 0 && !useTransitions && !disableDisplayNone) {
      contentStyle.display = "none";
    }

    if (animateOpacity) {
      contentStyle.transition = `opacity ${duration}ms ${easing} ${delay}ms`;
      // Add webkit vendor prefix still used by opera, blackberry...
      contentStyle.WebkitTransition = contentStyle.transition;

      if (currentHeight === 0) {
        contentStyle.opacity = 0;
      }
    }

    // Check if user passed aria-hidden prop
    const hasAriaHiddenProp = typeof divProps["aria-hidden"] !== "undefined";
    const ariaHidden = hasAriaHiddenProp ? divProps["aria-hidden"] : height === 0;

    return (
      <div
        {...divProps}
        aria-hidden={ariaHidden}
        className={`${animationStateClassNames} ${className}`}
        style={componentStyle}
        ref={ref}
      >
        <div
          className={contentClassName}
          style={contentStyle}
          ref={(el: HTMLDivElement) => {
            contentElement.current = el;

            if (contentRef) {
              contentRef.current = el;
            }
          }}
        >
          {children}
        </div>
      </div>
    );
  },
);

export default AnimateHeight;
