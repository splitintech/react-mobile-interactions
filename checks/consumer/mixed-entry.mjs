import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import * as esm from "@splitin/react-mobile-interactions";

const require = createRequire(import.meta.url);
const cjs = require("@splitin/react-mobile-interactions");
assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort());

function renderLayer(provider, consumer, id) {
  const controller = provider.createMobileBackController([{ id, onBack() {} }]);
  function Layer() {
    const layers = consumer.useMobileBackLayers();
    return createElement("span", null, layers.map((layer) => layer.id).join(","));
  }
  return createElement(provider.MobileBackProvider, { controller }, createElement(Layer));
}

assert.equal(renderToString(createElement("div", null,
  renderLayer(esm, cjs, "esm-provider"),
  renderLayer(cjs, esm, "cjs-provider"),
)), "<div><span>esm-provider</span><span>cjs-provider</span></div>");
