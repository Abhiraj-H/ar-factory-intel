import type { DetailedHTMLProps, HTMLAttributes } from "react";

type AFrameElement = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  [attribute: string]: unknown;
};

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "a-scene": AFrameElement;
      "a-marker": AFrameElement;
      "a-entity": AFrameElement;
      "a-circle": AFrameElement;
    }
  }
}

export {};
