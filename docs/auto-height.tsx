import React, { useRef, useState, useEffect } from 'react';
import AnimateHeight, { AnimateHeightProps, Height } from '../src/index';

// These props are set by the component itself
type AutoHeightProps = Omit<
  AnimateHeightProps,
  'height' | 'contentClassName' | 'contentRef' | 'disableDisplayNone'
>;

const AutoHeight = ({ children, ...props }: AutoHeightProps) => {
  const [height, setHeight] = useState<Height>('auto');
  const contentDiv = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = contentDiv.current as HTMLDivElement;

    const resizeObserver = new ResizeObserver(() => {
      setHeight(element.clientHeight);
    });

    resizeObserver.observe(element);

    return () => resizeObserver.disconnect();
  }, []);

  return (
    <AnimateHeight
      {...props}
      height={height}
      contentClassName="auto-content"
      contentRef={contentDiv}
      disableDisplayNone
    >
      {children}
    </AnimateHeight>
  );
};

export default AutoHeight;
