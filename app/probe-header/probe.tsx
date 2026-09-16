"use client";

import { useEffect, useState } from "react";

function rect(x: DOMRect) {
  return {
    top: Math.round(x.top),
    bottom: Math.round(x.bottom),
    cy: Math.round(x.top + x.height / 2),
    h: Math.round(x.height),
  };
}

export default function Probe() {
  const [info, setInfo] = useState("measuring…");

  useEffect(() => {
    const header = document.querySelector("header");
    const h1 = document.querySelector("header h1");
    const nav = document.querySelector("header nav");
    if (!header || !h1 || !nav) return;

    const links = Array.from(document.querySelectorAll("header nav a"));
    const buttons = Array.from(document.querySelectorAll("header button"));

    const textRect = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return rect(range.getBoundingClientRect());
    };

    setInfo(
      JSON.stringify(
        {
          viewport: { w: window.innerWidth, h: window.innerHeight },
          header: rect(header.getBoundingClientRect()),
          h1Brand: rect(h1.getBoundingClientRect()),
          h1Text: textRect(h1),
          nav: rect(nav.getBoundingClientRect()),
          navLineHeight: getComputedStyle(nav).lineHeight,
          links: links.map((a) => rect(a.getBoundingClientRect())),
          linkText: links.map(textRect),
          buttons: buttons.map((b) => rect(b.getBoundingClientRect())),
        },
        null,
        2
      )
    );
  }, []);

  return (
    <pre id="probe-out" className="whitespace-pre-wrap p-4 font-mono text-xs text-ink">
      {info}
    </pre>
  );
}
