import React, { useState } from "react";
import AnimateHeight from "../src/index";

type AccordionProps = {
  items: {
    title: string;
    content: string;
  }[];
};

const Accordion = ({ items }: AccordionProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="demo accordion">
      {items.map((item, index) => {
        const isOpen = index === openIndex;

        return (
          <div key={item.title} className="accordion-item">
            <h3>
              <button
                className="accordion-button"
                aria-expanded={isOpen}
                aria-controls={`panel-${index}`}
                onClick={() => setOpenIndex(isOpen ? null : index)}
              >
                {item.title}
              </button>
            </h3>
            <AnimateHeight id={`panel-${index}`} height={isOpen ? "auto" : 0}>
              <p className="accordion-content">{item.content}</p>
            </AnimateHeight>
          </div>
        );
      })}
    </div>
  );
};

export default Accordion;
