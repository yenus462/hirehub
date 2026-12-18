// Development only. Checks the page you are looking at for accessibility problems (using axe-core)
// and prints them in the browser console (F12). It is not part of the production build.
//   - It runs by itself 1.5 seconds after every page change.
//   - Type  auditPage()  in the console to run it again, for example after switching to dark mode.
import axe from "axe-core";

async function audit(label) {
  const theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
  const result = await axe.run(document, { resultTypes: ["violations"] });

  if (result.violations.length === 0) {
    console.log("%cAccessibility OK (" + theme + "): " + label, "color: green; font-weight: bold");
    return;
  }

  console.group("%cAccessibility: " + result.violations.length + " problem(s) (" + theme + "): " + label, "color: red; font-weight: bold");
  for (const violation of result.violations) {
    console.log("[" + violation.impact + "] " + violation.id + ": " + violation.help, violation.nodes.slice(0, 3).map((node) => node.target.join(" ")));
  }
  console.groupEnd();
}

window.auditPage = () => audit(location.pathname);

let lastKey = "";
let timer = null;
setInterval(() => {
  const key = location.pathname + location.search;
  if (key === lastKey) return;
  lastKey = key;
  clearTimeout(timer);
  timer = setTimeout(() => audit(key), 1500);
}, 500);