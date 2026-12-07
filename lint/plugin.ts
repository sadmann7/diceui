import { booleanDataAttribute } from "./boolean-data-attribute.ts";
import { commentStyle, noLowValueComments } from "./comment-style.ts";
import { noShadowedEventHandler } from "./no-shadowed-event-handler.ts";

export default {
  meta: { name: "diceui" },
  rules: {
    "boolean-data-attribute": booleanDataAttribute,
    "comment-style": commentStyle,
    "no-low-value-comments": noLowValueComments,
    "no-shadowed-event-handler": noShadowedEventHandler,
  },
};
