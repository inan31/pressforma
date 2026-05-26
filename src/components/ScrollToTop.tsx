import { useRef, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const prevPathnameRef = useRef(pathname);

  useLayoutEffect(() => {
    if (pathname !== prevPathnameRef.current && navigationType !== "POP") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    prevPathnameRef.current = pathname;
  }, [pathname, navigationType]);

  return null;
};

export default ScrollToTop;
