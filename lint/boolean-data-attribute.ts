interface AstNode {
  type: string;
  [key: string]: unknown;
}

interface RuleContext {
  report: (diagnostic: { node: AstNode; message: string }) => void;
}

const BOOLEAN_DATA_NAMES = new Set([
  "disabled",
  "dragging",
  "highlighted",
  "invalid",
  "pressed",
  "readonly",
  "required",
]);

const BOOLEAN_DATA_ATTRS = new Set(
  [...BOOLEAN_DATA_NAMES].map((name) => `data-${name}`),
);

export const booleanDataAttribute = {
  meta: {
    type: "problem" as const,
    docs: {
      description:
        'Enforces presence-only boolean data attributes in JSX (`cond ? "" : undefined`) and boolean values in Base UI `useRender` state',
    },
  },
  create(context: RuleContext) {
    return {
      JSXAttribute(node: AstNode) {
        const nameNode = node.name as
          | { type: string; name?: string }
          | undefined;
        const attrName =
          nameNode?.type === "JSXIdentifier" ? (nameNode.name ?? "") : "";
        if (!BOOLEAN_DATA_ATTRS.has(attrName)) return;

        const value = node.value as AstNode | null | undefined;
        if (!value || value.type === "Literal") return;
        if (value.type !== "JSXExpressionContainer") return;

        const expr = value.expression as AstNode | undefined;
        if (!expr || !canRenderFalse(expr)) return;

        context.report({
          node,
          message: `Pass \`${attrName}={condition ? "" : undefined}\` instead of a boolean expression; \`${attrName}="false"\` still matches \`[${attrName}]\` selectors.`,
        });
      },
      CallExpression(node: AstNode) {
        const callee = node.callee as
          | { type: string; name?: string }
          | undefined;
        if (callee?.type !== "Identifier" || callee.name !== "useRender")
          return;

        const firstArg = (node.arguments as AstNode[] | undefined)?.[0];
        if (!firstArg || firstArg.type !== "ObjectExpression") return;

        const props = (firstArg.properties as AstNode[] | undefined) ?? [];
        const stateProp = props.find((prop) => {
          if (prop.type !== "Property" || prop.computed) return false;
          const key = prop.key as { type: string; name?: string } | undefined;
          return key?.type === "Identifier" && key.name === "state";
        });
        const stateObj = stateProp?.value as AstNode | undefined;
        if (!stateObj || stateObj.type !== "ObjectExpression") return;

        for (const prop of collectStateProperties(stateObj)) {
          const keyName = getPropertyName(prop);
          if (!keyName) continue;
          const val = prop.value as AstNode | undefined;
          if (!val || !containsEmptyStringLiteral(val)) continue;

          context.report({
            node: prop,
            message: `Pass a boolean for \`useRender\` \`state.${keyName}\` instead of \`""\`; Base UI drops empty-string state values and never renders \`data-${keyName}\`.`,
          });
        }
      },
    };
  },
};

function collectStateProperties(obj: AstNode): AstNode[] {
  const result: AstNode[] = [];
  for (const prop of (obj.properties as AstNode[] | undefined) ?? []) {
    if (prop.type === "Property" && !prop.computed) {
      result.push(prop);
    } else if (prop.type === "SpreadElement") {
      for (const nested of collectObjectExpressions(
        prop.argument as AstNode | undefined,
      )) {
        result.push(...collectStateProperties(nested));
      }
    }
  }
  return result;
}

function collectObjectExpressions(node: AstNode | undefined): AstNode[] {
  if (!node) return [];
  if (node.type === "ObjectExpression") return [node];
  if (node.type === "LogicalExpression") {
    return [
      ...collectObjectExpressions(node.left as AstNode | undefined),
      ...collectObjectExpressions(node.right as AstNode | undefined),
    ];
  }
  if (node.type === "ConditionalExpression") {
    return [
      ...collectObjectExpressions(node.consequent as AstNode | undefined),
      ...collectObjectExpressions(node.alternate as AstNode | undefined),
    ];
  }
  return [];
}

function getPropertyName(prop: AstNode): string | undefined {
  const key = prop.key as AstNode | undefined;
  if (!key) return undefined;
  if (key.type === "Identifier") return key.name as string;
  if (key.type === "Literal" && typeof key.value === "string") return key.value;
  return undefined;
}

const COMPARISON_OPERATORS = new Set([
  "==",
  "!=",
  "===",
  "!==",
  "<",
  "<=",
  ">",
  ">=",
  "in",
  "instanceof",
]);

function canRenderFalse(node: AstNode): boolean {
  switch (node.type) {
    case "Identifier":
      return node.name !== "undefined";
    case "Literal":
      return typeof node.value === "boolean";
    case "UnaryExpression":
      return node.operator === "!";
    case "BinaryExpression":
      return COMPARISON_OPERATORS.has(node.operator as string);
    case "MemberExpression":
      return !node.computed;
    case "ChainExpression":
    case "TSAsExpression":
    case "TSNonNullExpression":
    case "TSSatisfiesExpression":
      return canRenderFalse(node.expression as AstNode);
    case "CallExpression": {
      const callee = node.callee as { type: string; name?: string };
      return callee.type === "Identifier" && callee.name === "Boolean";
    }
    case "LogicalExpression":
      if (node.operator === "||") {
        return canRenderFalse(node.right as AstNode);
      }
      return (
        node.operator === "&&" ||
        canRenderFalse(node.left as AstNode) ||
        canRenderFalse(node.right as AstNode)
      );
    case "ConditionalExpression":
      return (
        canRenderFalse(node.consequent as AstNode) ||
        canRenderFalse(node.alternate as AstNode)
      );
    default:
      return false;
  }
}

function containsEmptyStringLiteral(node: AstNode): boolean {
  if (isEmptyString(node)) return true;
  if (node.type === "ConditionalExpression") {
    const consequent = node.consequent as AstNode | undefined;
    const alternate = node.alternate as AstNode | undefined;
    return (
      Boolean(consequent && containsEmptyStringLiteral(consequent)) ||
      Boolean(alternate && containsEmptyStringLiteral(alternate))
    );
  }
  if (node.type === "LogicalExpression") {
    const left = node.left as AstNode | undefined;
    const right = node.right as AstNode | undefined;
    return (
      Boolean(left && containsEmptyStringLiteral(left)) ||
      Boolean(right && containsEmptyStringLiteral(right))
    );
  }
  return false;
}

function isEmptyString(node: AstNode): boolean {
  return (
    (node.type === "Literal" && node.value === "") ||
    (node.type === "TemplateLiteral" &&
      ((node.expressions as AstNode[] | undefined)?.length ?? 0) === 0 &&
      ((node.quasis as { value?: { raw?: string } }[] | undefined)?.[0]?.value
        ?.raw ?? "") === "")
  );
}
