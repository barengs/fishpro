import { useContext } from "react";
import { PageTransitionContext } from "./pageTransitionContext";

export function usePageTransition() {
  return useContext(PageTransitionContext);
}
