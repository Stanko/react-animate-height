import React, { CSSProperties, useEffect, useRef, useState } from "react";

// ------------------ Types

export type Height = "auto" | number | `${number}%`;

const ANIMATION_STATE_CLASSES = {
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

export type AnimationStateClasses = { [K in keyof typeof ANIMATION_STATE_CLASSES]: string };

export interface AnimateHeightProps extends React.HTMLAttributes<HTMLDivElement> {
  animateOpacity?: boolean;
  animationStateClasses?: Partial<AnimationStateClasses>;
  applyInlineTransitions?: boolean;
  contentClassName?: string;
  contentRef?: React.RefObject<HTMLDivElement | null>;
  delay?: number;
  disableDisplayNone?: boolean;
  duration?: number;
  easing?: string;
  height: Height;
  onHeightAnimationEnd?: (newHeight: Height) => any;
  onHeightAnimationStart?: (newHeight: Height) => any;
  // display and height are set by the component itself, therefore ignored
  style?: Omit<CSSProperties, "display" | "height">;
}

// ------------------ Helpers

// With correctly typed props, everything that is not fixed is "auto"
function isFixedHeight(height: Height) {
  return typeof height === "number" || /%$/.test(height);
}

// Returns the height in pixels, so different types of heights can be compared
function getHeightInPixels(height: Height, contentHeight: number, parent: Element | null) {
  if (typeof height === "number") {
    return height;
  }

  if (isFixedHeight(height) && parent) {
    const { paddingTop, paddingBottom } = getComputedStyle(parent);
    const parentHeight = parent.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);

    // Percentages have no effect if parent has no height
    return (parentHeight * parseFloat(height)) / 100 || contentHeight;
  }

  return contentHeight;
}

function getPrefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion)").matches;
}

// ------------------ Component

const AnimateHeight = React.forwardRef<HTMLDivElement, AnimateHeightProps>(
  (
    {
      animateOpacity = false,
      animationStateClasses,
      applyInlineTransitions = true,
      "aria-hidden": ariaHidden,
      children,
      className = "",
      contentClassName,
      contentRef,
      delay: userDelay = 0,
      disableDisplayNone = false,
      duration: userDuration = 500,
      easing = "ease",
      height: userHeight,
      onHeightAnimationEnd,
      onHeightAnimationStart,
      style,
      ...divProps
    },
    ref,
  ) => {
    // ------------------ Initialization
    // Converts zero and negative values (including percentages) to 0
    const height = parseFloat(String(userHeight)) <= 0 ? 0 : userHeight;

    const prevHeight = useRef<Height>(height);
    const contentElementRef = useRef<HTMLDivElement | null>(null);

    // Completes the current animation, set only while animating
    const completeAnimation = useRef<(() => void) | undefined>(undefined);

    const disableDisplayNoneRef = useRef(disableDisplayNone);

    const [prefersReducedMotion] = useState(getPrefersReducedMotion);
    const delay = prefersReducedMotion ? 0 : userDelay;
    const duration = prefersReducedMotion ? 0 : userDuration;

    // Height applied to the element, while animating to and from "auto" it is set in pixels
    const [currentHeight, setCurrentHeight] = useState<Height>(height);
    const [isAnimating, setIsAnimating] = useState(false);
    const [direction, setDirection] = useState(0);

    // Collapsed content gets "display: none" after mount, to allow children to measure themselves first
    // Empty content doesn't get it, otherwise ResizeObserver can't notice when it is filled
    // In both cases "visibility: hidden" is used instead, to prevent tabbing into it
    const [canUseDisplayNone, setCanUseDisplayNone] = useState(height !== 0);

    useEffect(() => {
      setCanUseDisplayNone(!!contentElementRef.current?.hasChildNodes?.());
    }, []);

    // ------------------ Display none update
    useEffect(() => {
      // Prop can be changed while animating, so the latest value is stored for timeouts to read it
      disableDisplayNoneRef.current = disableDisplayNone;

      if (disableDisplayNone && contentElementRef.current?.style) {
        // Might be set directly on the element when animation ends
        contentElementRef.current.style.display = "";
      }
    }, [disableDisplayNone]);

    // ------------------ Height update
    useEffect(() => {
      const contentElement = contentElementRef.current;

      if (!contentElement) {
        return;
      }

      // Effect can run without height being changed (on mount, or when <Activity> is shown again)
      if (height === prevHeight.current) {
        // If animation was interrupted, skip to the end
        completeAnimation.current?.();
        return;
      }

      // Show content before animation starts, it has to be visible to be measured
      contentElement.style.display = "";

      // Overflow prevents margins from collapsing while measuring
      contentElement.style.overflow = "hidden";
      const contentHeight = contentElement.offsetHeight;
      contentElement.style.overflow = "";

      // "auto" can't be animated
      // Animate to the content height instead, and set it to "auto" when animation ends
      const isFixed = isFixedHeight(height);
      const targetHeight = isFixed ? height : contentHeight;

      // Compare with the currently visible height, because animation might be interrupted
      const wrapperElement = contentElement.parentElement!;
      const visibleHeight = parseFloat(getComputedStyle(wrapperElement).height);
      const endHeight = getHeightInPixels(height, contentHeight, wrapperElement.parentElement);

      let timeoutID: ReturnType<typeof setTimeout>;

      const end = () => {
        const hasContent = contentElement.hasChildNodes();

        completeAnimation.current = undefined;
        setCanUseDisplayNone(hasContent);
        setCurrentHeight(isFixed ? height : "auto");
        setIsAnimating(false);

        // Render does the same, but content has to be hidden before the callback is executed
        if (height === 0 && hasContent && !disableDisplayNoneRef.current) {
          contentElement.style.display = "none";
        }

        // ANIMATION ENDS, run a callback if it exists
        onHeightAnimationEnd?.(targetHeight);
      };

      const start = () => {
        completeAnimation.current = end;
        setCurrentHeight(targetHeight);
        timeoutID = setTimeout(end, duration + delay);

        // ANIMATION STARTS, run a callback if it exists
        onHeightAnimationStart?.(targetHeight);
      };

      prevHeight.current = height;
      setDirection(endHeight - visibleHeight);
      setIsAnimating(true);

      if (currentHeight === "auto") {
        // Set the fixed height first, to be able to use transition
        // Short timeout allows browser to render it before animation starts
        setCurrentHeight(contentHeight);
        timeoutID = setTimeout(start, 50);
        completeAnimation.current = () => {
          start();
          clearTimeout(timeoutID);
          end();
        };
      } else {
        start();
      }

      return () => clearTimeout(timeoutID);

      // This should be explicitly run only on height change
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [height]);

    // ------------------ Render

    const classes: AnimationStateClasses = {
      ...ANIMATION_STATE_CLASSES,
      ...animationStateClasses,
    };

    const stateClassNames = isAnimating
      ? [
          classes.animating,
          direction < 0 && classes.animatingUp,
          direction > 0 && classes.animatingDown,
          height === 0 && classes.animatingToHeightZero,
          height === "auto" && classes.animatingToHeightAuto,
          height !== 0 && height !== "auto" && classes.animatingToHeightSpecific,
        ]
      : [
          classes.static,
          currentHeight === 0 && classes.staticHeightZero,
          currentHeight === "auto" && classes.staticHeightAuto,
          currentHeight !== 0 && currentHeight !== "auto" && classes.staticHeightSpecific,
        ];

    const componentStyle: CSSProperties = {
      ...style,
      height: currentHeight,
      overflow: isAnimating || isFixedHeight(currentHeight) ? "hidden" : style?.overflow,
    };

    if (isAnimating && applyInlineTransitions) {
      const transition = `height ${duration}ms ${easing} ${delay}ms`;

      // Include transition passed through styles
      componentStyle.transition = style?.transition
        ? `${style.transition}, ${transition}`
        : transition;

      // Add webkit vendor prefix for legacy browser (to be removed in the next major version)
      componentStyle.WebkitTransition = componentStyle.transition;
    }

    const contentStyle: CSSProperties = {};

    // Hide content if height is 0 (to prevent tabbing into it)
    // If it is animating, content will be hidden when animation ends
    if (currentHeight === 0 && !isAnimating && !disableDisplayNone) {
      if (canUseDisplayNone) {
        contentStyle.display = "none";
      } else {
        contentStyle.visibility = "hidden";
      }
    }

    if (animateOpacity) {
      contentStyle.transition = `opacity ${duration}ms ${easing} ${delay}ms`;
      // Add webkit vendor prefix for legacy browser (to be removed in the next major version)
      contentStyle.WebkitTransition = contentStyle.transition;

      if (currentHeight === 0) {
        contentStyle.opacity = 0;
      }
    }

    return (
      <div
        {...divProps}
        aria-hidden={ariaHidden === undefined ? height === 0 : ariaHidden}
        className={`${stateClassNames.filter(Boolean).join(" ")} ${className}`}
        style={componentStyle}
        ref={ref}
      >
        <div
          className={contentClassName}
          style={contentStyle}
          ref={(el: HTMLDivElement | null) => {
            contentElementRef.current = el;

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
