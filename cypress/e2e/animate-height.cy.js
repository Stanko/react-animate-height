// Clicks the button and makes sure the animation has started
const animateTo = (height) => {
  cy.get(`#test-1-${String(height).replace("%", "percent")}`).click();
  expectClasses("rah-animating");
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForAnimationEnd = () => expectClasses("rah-static");

const expectClasses = (...classNames) => {
  cy.get("#test-1").should(($element) => {
    classNames.forEach((className) => expect($element).to.have.class(className));
  });
};

const expectCollapsedWithDisplay = (display) => {
  cy.get("#test-2").should("have.class", "rah-static--height-zero");
  cy.get("#test-2").children().should("have.css", "display", display);
};

const toggleDisplayNoneWhileAnimating = () => {
  cy.get("#test-2").should(($element) => expect($element).to.have.class("rah-animating"));
  // Native click, because Cypress commands can be slower than the animation
  cy.window().then((win) => {
    const element = win.document.querySelector("#test-2");
    expect(element.classList.contains("rah-animating")).to.equal(true);
    win.document.querySelector("#test-2-toggle-display-none").click();
  });
};

describe("React AnimateHeight", () => {
  beforeEach(() => {
    cy.visit("http://localhost:8080", {
      onBeforeLoad: (win) => {
        // Test page logs a warning every time a callback is executed
        cy.spy(win.console, "warn").as("warn");
      },
    });
  });

  it("Animates content to correct height and applies accessibility properties", () => {
    const expectCollapsed = () => {
      cy.get("#test-1").should(($element) => {
        expect($element[0].style.height).to.equal("0px");
        expect($element).to.have.css("height", "0px");
        expect($element).to.have.attr("aria-hidden", "true");
        expect($element.children()).to.have.css("display", "none");
      });
    };

    const expectOpen = (styleHeight, getComputedHeight) => {
      cy.get("#test-1").should(($element) => {
        const $content = $element.children();

        expect($element[0].style.height).to.equal(styleHeight);
        expect($element).to.have.css("height", getComputedHeight($content));
        expect($element).to.have.attr("aria-hidden", "false");
        expect($content).to.have.css("display", "block");
      });
    };

    expectCollapsed();

    animateTo("auto");
    waitForAnimationEnd();
    expectOpen("auto", ($content) => $content.css("height"));

    animateTo(0);
    waitForAnimationEnd();
    expectCollapsed();

    animateTo(100);
    waitForAnimationEnd();
    expectOpen("100px", () => "100px");

    animateTo(0);
    waitForAnimationEnd();
    expectCollapsed();

    // Parent is 500px tall
    animateTo("50%");
    waitForAnimationEnd();
    expectOpen("50%", () => "250px");

    animateTo(0);
    waitForAnimationEnd();
    expectCollapsed();
  });

  it("Applies CSS classes", () => {
    animateTo("auto");
    expectClasses("rah-static", "rah-static--height-auto");

    animateTo(0);
    expectClasses("rah-animating", "rah-animating--up");
    expectClasses("rah-static", "rah-static--height-zero");

    animateTo(100);
    expectClasses("rah-animating", "rah-animating--down", "rah-animating--to-height-specific");
    expectClasses("rah-static", "rah-static--height-specific");

    animateTo("auto");
    expectClasses("rah-static", "rah-static--height-auto");

    animateTo(100);
    expectClasses("rah-animating", "rah-animating--up", "rah-animating--to-height-specific");
    expectClasses("rah-static", "rah-static--height-specific");

    // Parent is 500px tall, so 50% is 250px
    animateTo("50%");
    expectClasses("rah-animating", "rah-animating--down", "rah-animating--to-height-specific");
    expectClasses("rah-static", "rah-static--height-specific");
  });

  it("Compares auto with the content height when applying direction classes", () => {
    animateTo("auto");
    waitForAnimationEnd();

    // Taller than the content
    animateTo(2000);
    expectClasses("rah-animating", "rah-animating--down");
    waitForAnimationEnd();

    animateTo("auto");
    expectClasses("rah-animating", "rah-animating--up");
  });

  it("Executes callbacks", () => {
    cy.get("#test-1-toggle-callbacks").click();

    animateTo("auto");
    cy.get("@warn").should("have.callCount", 1);
    waitForAnimationEnd();
    cy.get("@warn").should("have.callCount", 2);

    animateTo(0);
    cy.get("@warn").should("have.callCount", 3);
    waitForAnimationEnd();
    cy.get("@warn").should("have.callCount", 4);
  });

  it("Hides content before the end callback is executed", () => {
    cy.get("#test-2-0").click();
    cy.get("@warn").should("be.calledWith", "Test 2 ended", 0, "none");
  });

  it("Compares percentages with other heights when applying direction classes", () => {
    animateTo(2000);
    waitForAnimationEnd();

    animateTo("50%");
    expectClasses("rah-animating", "rah-animating--up");
    waitForAnimationEnd();

    // Content is taller than 50% of the parent
    animateTo("auto");
    expectClasses("rah-animating", "rah-animating--down");
    waitForAnimationEnd();

    animateTo("50%");
    expectClasses("rah-animating", "rah-animating--up");
    waitForAnimationEnd();

    animateTo(100);
    expectClasses("rah-animating", "rah-animating--up");
  });

  it("Uses visible height for direction classes when animation is interrupted", () => {
    cy.get("#test-2-0").click();
    cy.get("#test-2").should("have.class", "rah-static--height-zero");

    cy.window().then(async (win) => {
      const element = win.document.querySelector("#test-2");

      win.document.querySelector("#test-2-auto").click();
      await wait(50);
      expect(element.offsetHeight).to.be.lessThan(200);
      win.document.querySelector("#test-2-200").click();
      await wait(20);

      expect(element.classList.contains("rah-animating--down")).to.equal(true);
      expect(element.classList.contains("rah-animating--up")).to.equal(false);
    });
  });

  it("Allows children to measure themselves on mount when collapsed", () => {
    cy.get("#test-3").should("have.class", "rah-static--height-zero");
    cy.get("#test-3").children().should("have.css", "display", "none");
    cy.get("#test-3-width").invoke("text").then(Number).should("be.greaterThan", 0);
  });

  it("Opens when ResizeObserver is used and empty content is filled", () => {
    // Content is empty at the start
    cy.get("#test-4").should("have.class", "rah-static--height-zero");

    cy.get("#test-4-toggle").click();
    cy.get("#test-4").should("have.css", "height", "40px");

    cy.get("#test-4-toggle").click();
    cy.get("#test-4").should("have.class", "rah-static--height-zero");

    cy.get("#test-4-toggle").click();
    cy.get("#test-4").should("have.css", "height", "40px");
  });

  it("Prevents focusing content added while collapsed", () => {
    const expectFocusable = (isFocusable) => {
      cy.get("#test-5-content").should(($element) => {
        const element = $element[0];
        element.focus();
        expect(element.ownerDocument.activeElement === element).to.equal(isFocusable);
        element.blur();
      });
    };

    cy.get("#test-5-load").click();
    expectFocusable(false);

    cy.get("#test-5-toggle").click();
    cy.get("#test-5").should("have.class", "rah-static--height-auto");
    expectFocusable(true);

    cy.get("#test-5-toggle").click();
    cy.get("#test-5").should("have.class", "rah-static--height-zero");
    expectFocusable(false);
  });

  it("Handles percentages written with an exponent", () => {
    animateTo("auto");
    waitForAnimationEnd();

    animateTo("1e-7%");
    expectClasses("rah-static", "rah-static--height-specific");
    cy.get("#test-1").should("have.css", "height", "0px");
    cy.get("#test-1").should("have.css", "overflow", "hidden");
  });

  it("Respects overflow passed through styles", () => {
    cy.get("#test-2").should("have.css", "overflow", "auto");
  });

  it("Doesn't jump to full height when closed while opening", () => {
    cy.get("#test-2-0").click();
    cy.get("#test-2").should("have.class", "rah-static--height-zero");

    cy.window().then(async (win) => {
      const element = win.document.querySelector("#test-2");

      win.document.querySelector("#test-2-auto").click();
      await wait(100);
      win.document.querySelector("#test-2-0").click();
      await wait(20);

      expect(element.offsetHeight).to.be.greaterThan(0);
      expect(element.offsetHeight).to.be.lessThan(element.firstElementChild.offsetHeight);
    });
  });

  it("Updates content display when disableDisplayNone is toggled while height is zero", () => {
    cy.get("#test-2-0").click();
    expectCollapsedWithDisplay("none");
    cy.get("#test-2-toggle-display-none").click();
    expectCollapsedWithDisplay("block");
    cy.get("#test-2-toggle-display-none").click();
    expectCollapsedWithDisplay("none");
  });

  it("Keeps content displayed when disableDisplayNone is turned on while closing", () => {
    cy.get("#test-2-0").click();
    toggleDisplayNoneWhileAnimating();
    expectCollapsedWithDisplay("block");
  });

  it("Hides content when disableDisplayNone is turned off while closing", () => {
    cy.get("#test-2-toggle-display-none").click();
    cy.get("#test-2-0").click();
    toggleDisplayNoneWhileAnimating();
    expectCollapsedWithDisplay("none");
  });

  it("Finishes the animation when Activity is hidden and shown again", () => {
    cy.get("#test-2-0").click();
    cy.get("#test-2").should("have.class", "rah-static--height-zero");

    cy.window().then(async (win) => {
      const click = async (id) => {
        win.document.querySelector(id).click();
        await wait(50);
      };

      await click("#test-2-auto");
      await click("#test-2-toggle-activity");
      await click("#test-2-toggle-activity");
    });

    const openHeight = Cypress.sinon.match((height) => height > 0);
    cy.get("@warn").should("be.calledWith", "Test 2 ended", openHeight);

    cy.get("#test-2").should(($element) => {
      expect($element).to.have.class("rah-static--height-auto");
      expect($element[0].style.height).to.equal("auto");
      expect($element).to.have.css("overflow", "auto");
    });
  });
});
