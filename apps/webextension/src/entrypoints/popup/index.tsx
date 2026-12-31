import { render } from "solid-js/web";
import { App } from "./app";
import { layout } from "./layout";
import "./index.css";

const root = document.querySelector("body");

if (root) {
  const shown = layout();
  document.documentElement.dataset.layout = shown;
  render(() => <App layout={shown} />, root);
}
