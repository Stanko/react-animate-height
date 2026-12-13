// Make sure to run `npm run build` before running these tests
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

import { createElement } from "react";
import { renderToString } from "react-dom/server";

import AnimateHeight from "react-animate-height";

const require = createRequire(import.meta.url);
const AnimateHeightCJS = require("react-animate-height").default;

const render = (props, Component = AnimateHeight) =>
  renderToString(createElement(Component, props, "Hello World"));

// "display: none" is applied after mount, until then content is hidden using visibility
const COLLAPSED =
  '<div aria-hidden="true" class="rah-static rah-static--height-zero " style="height:0;overflow:hidden"><div style="visibility:hidden">Hello World</div></div>';

test("height 0 is collapsed", () => {
  assert.equal(render({ height: 0 }), COLLAPSED);
});

test("height auto is open", () => {
  assert.equal(
    render({ height: "auto" }),
    '<div aria-hidden="false" class="rah-static rah-static--height-auto " style="height:auto"><div>Hello World</div></div>',
  );
});

test("specific height is applied in pixels", () => {
  assert.equal(
    render({ height: 100 }),
    '<div aria-hidden="false" class="rah-static rah-static--height-specific " style="height:100px;overflow:hidden"><div>Hello World</div></div>',
  );
});

test("0% and negative heights are collapsed", () => {
  assert.equal(render({ height: "0%" }), COLLAPSED);
  assert.equal(render({ height: -10 }), COLLAPSED);
});

test("aria-hidden prop overrides the default", () => {
  assert.match(render({ height: 0, "aria-hidden": false }), /aria-hidden="false"/);
  assert.match(render({ height: "auto", "aria-hidden": true }), /aria-hidden="true"/);
});

test("CommonJS build renders the same HTML", () => {
  assert.equal(render({ height: 0 }, AnimateHeightCJS), COLLAPSED);
});
