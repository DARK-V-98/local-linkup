import { getLang } from "./lib/lang";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

document.documentElement.lang = getLang();

createRoot(document.getElementById("root")!).render(<App />);
