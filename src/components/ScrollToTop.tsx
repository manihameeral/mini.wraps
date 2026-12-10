import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { smooth } from "../lib/smoothScrollRef";

// Every time the customer opens a new page, start at the top of it.
export function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  const navType = useNavigationType();

  useLayoutEffect(() => {
    // links to a section (like /help#faq) scroll themselves, and Back keeps the old position
    if (hash || navType === "POP") return;
    smooth.lenis?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [pathname, search, hash, navType]);

  return null;
}