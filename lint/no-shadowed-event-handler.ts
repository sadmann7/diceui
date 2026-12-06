interface AstNode {
  type: string;
  parent?: AstNode;
  [key: string]: unknown;
}

interface IdentifierNode extends AstNode {
  type: "Identifier";
  name: string;
}

interface JSXAttributeNode extends AstNode {
  type: "JSXAttribute";
  name: { type: string; name?: string };
}

interface JSXSpreadAttributeNode extends AstNode {
  type: "JSXSpreadAttribute";
  argument: AstNode;
}

interface JSXOpeningElementNode extends AstNode {
  type: "JSXOpeningElement";
  attributes: (JSXAttributeNode | JSXSpreadAttributeNode)[];
}

interface FunctionLikeNode extends AstNode {
  params: AstNode[];
  body: AstNode;
}

interface RuleContext {
  report: (diagnostic: { node: AstNode; message: string }) => void;
}

interface SpreadBinding {
  destructured: Set<string>;
  propType: AstNode | undefined;
  sourceName: string | undefined;
  fn: FunctionLikeNode;
}

const EVENT_HANDLER = /^on[A-Z]/;

export const noShadowedEventHandler = {
  meta: {
    type: "problem" as const,
    docs: {
      description:
        "Forbids setting an event handler after spreading component props without destructuring and composing it or omitting it from the prop type",
    },
  },
  create(context: RuleContext) {
    const declarations = new Map<string, AstNode>();
    const pending: {
      attr: JSXAttributeNode;
      handlerName: string;
      spreadName: string;
      fn: FunctionLikeNode;
    }[] = [];

    return {
      TSInterfaceDeclaration(node: AstNode) {
        const id = node.id as IdentifierNode | undefined;
        if (id?.name) declarations.set(id.name, node);
      },
      TSTypeAliasDeclaration(node: AstNode) {
        const id = node.id as IdentifierNode | undefined;
        if (id?.name) declarations.set(id.name, node);
      },
      JSXOpeningElement(node: JSXOpeningElementNode) {
        let spreadName: string | undefined;
        for (const attr of node.attributes) {
          if (attr.type === "JSXSpreadAttribute") {
            if (attr.argument.type === "Identifier") {
              spreadName = (attr.argument as IdentifierNode).name;
            }
            continue;
          }
          if (!spreadName || attr.type !== "JSXAttribute") continue;
          const name = attr.name.type === "JSXIdentifier" ? attr.name.name : "";
          if (!name || !EVENT_HANDLER.test(name)) continue;

          const fn = findEnclosingFunction(node);
          if (!fn) continue;
          pending.push({ attr, handlerName: name, spreadName, fn });
        }
      },
      "Program:exit"() {
        for (const { attr, handlerName, spreadName, fn } of pending) {
          const binding = resolveSpreadBinding(fn, spreadName);
          if (!binding) continue;
          if (binding.destructured.has(handlerName)) continue;
          if (
            hasMemberAccess(binding.fn.body, spreadName, handlerName) ||
            (binding.sourceName &&
              hasMemberAccess(binding.fn.body, binding.sourceName, handlerName))
          ) {
            continue;
          }
          const omitted = getOmittedKeys(
            binding.propType,
            declarations,
            new Set(),
          );
          if (omitted.has(handlerName)) continue;

          context.report({
            node: attr,
            message: `Destructure \`${handlerName}\` from props and compose it with the internal handler, or omit \`${handlerName}\` from the prop type, so spreading \`{...${spreadName}}\` does not drop consumer callbacks.`,
          });
        }
      },
    };
  },
};

function findEnclosingFunction(node: AstNode): FunctionLikeNode | undefined {
  let current = node.parent;
  while (current) {
    if (
      current.type === "FunctionDeclaration" ||
      current.type === "FunctionExpression" ||
      current.type === "ArrowFunctionExpression"
    ) {
      return current as FunctionLikeNode;
    }
    current = current.parent;
  }
  return undefined;
}

function resolveSpreadBinding(
  startFn: FunctionLikeNode,
  spreadName: string,
): SpreadBinding | undefined {
  let fn: FunctionLikeNode | undefined = startFn;
  while (fn) {
    const firstParam = fn.params[0];
    if (firstParam) {
      const paramPattern =
        firstParam.type === "AssignmentPattern"
          ? (firstParam.left as AstNode)
          : firstParam;

      if (paramPattern.type === "ObjectPattern") {
        const parsed = parseObjectPattern(paramPattern);
        if (parsed.restName === spreadName) {
          return {
            destructured: parsed.keys,
            propType: getTypeAnnotation(paramPattern),
            sourceName: undefined,
            fn,
          };
        }
      }

      if (paramPattern.type === "Identifier") {
        const paramName = (paramPattern as IdentifierNode).name;
        const propType = getTypeAnnotation(paramPattern);
        if (paramName === spreadName) {
          return {
            destructured: new Set(),
            propType,
            sourceName: paramName,
            fn,
          };
        }
        const local = findLocalRestBinding(fn.body, paramName, spreadName);
        if (local) {
          return {
            destructured: local,
            propType,
            sourceName: paramName,
            fn,
          };
        }
      }
    }
    fn = findEnclosingFunction(fn);
  }
  return undefined;
}

function parseObjectPattern(pattern: AstNode) {
  const keys = new Set<string>();
  let restName: string | undefined;
  const properties = (pattern.properties as AstNode[] | undefined) ?? [];
  for (const prop of properties) {
    if (prop.type === "RestElement") {
      const arg = prop.argument as AstNode | undefined;
      if (arg?.type === "Identifier") restName = (arg as IdentifierNode).name;
    } else if (prop.type === "Property" && !prop.computed) {
      const key = prop.key as AstNode | undefined;
      if (key?.type === "Identifier") keys.add((key as IdentifierNode).name);
      else if (key?.type === "Literal" && typeof key.value === "string") {
        keys.add(key.value);
      }
    }
  }
  return { keys, restName };
}

function findLocalRestBinding(
  body: AstNode,
  sourceName: string,
  spreadName: string,
): Set<string> | undefined {
  if (body.type !== "BlockStatement") return undefined;
  const statements = (body.body as AstNode[] | undefined) ?? [];
  for (const stmt of statements) {
    if (stmt.type !== "VariableDeclaration") continue;
    const decls = (stmt.declarations as AstNode[] | undefined) ?? [];
    for (const decl of decls) {
      const id = decl.id as AstNode | undefined;
      const init = decl.init as AstNode | undefined;
      if (
        id?.type === "ObjectPattern" &&
        init?.type === "Identifier" &&
        (init as IdentifierNode).name === sourceName
      ) {
        const parsed = parseObjectPattern(id);
        if (parsed.restName === spreadName) return parsed.keys;
      }
    }
  }
  return undefined;
}

function hasMemberAccess(
  root: AstNode,
  objectName: string,
  propName: string,
): boolean {
  let found = false;
  walk(root, (node) => {
    if (found) return;
    if (node.type !== "MemberExpression" || node.computed) return;
    const obj = node.object as AstNode | undefined;
    const prop = node.property as AstNode | undefined;
    if (
      obj?.type === "Identifier" &&
      (obj as IdentifierNode).name === objectName &&
      prop?.type === "Identifier" &&
      (prop as IdentifierNode).name === propName
    ) {
      found = true;
    }
  });
  return found;
}

function walk(node: AstNode, visit: (node: AstNode) => void) {
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === "parent" || key === "loc" || key === "range") continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item && typeof item === "object" && "type" in item) {
          walk(item as AstNode, visit);
        }
      }
    } else if (value && typeof value === "object" && "type" in value) {
      walk(value as AstNode, visit);
    }
  }
}

function getTypeAnnotation(node: AstNode): AstNode | undefined {
  const ta = node.typeAnnotation as AstNode | undefined;
  if (!ta) return undefined;
  return (ta.typeAnnotation as AstNode | undefined) ?? ta;
}

function getOmittedKeys(
  typeNode: AstNode | undefined,
  declarations: Map<string, AstNode>,
  seen: Set<string>,
): Set<string> {
  const omitted = new Set<string>();
  if (!typeNode) return omitted;

  if (typeNode.type === "TSTypeReference") {
    const name = getTypeName(typeNode.typeName as AstNode | undefined);
    const params = getTypeArguments(typeNode);
    if (name === "Omit" && params.length >= 2) {
      for (const key of extractStringLiterals(params[1])) omitted.add(key);
      for (const key of getOmittedKeys(params[0], declarations, seen)) {
        omitted.add(key);
      }
      return omitted;
    }
    if (name && !seen.has(name)) {
      const decl = declarations.get(name);
      if (decl) {
        seen.add(name);
        for (const key of getOmittedKeys(decl, declarations, seen)) {
          omitted.add(key);
        }
      }
    }
    return omitted;
  }

  if (typeNode.type === "TSInterfaceDeclaration") {
    const heritages = (typeNode.extends as AstNode[] | undefined) ?? [];
    for (const heritage of heritages) {
      const name = getTypeName(heritage.expression as AstNode | undefined);
      const params = getTypeArguments(heritage);
      if (name === "Omit" && params.length >= 2) {
        for (const key of extractStringLiterals(params[1])) omitted.add(key);
        for (const key of getOmittedKeys(params[0], declarations, seen)) {
          omitted.add(key);
        }
      } else if (name && !seen.has(name)) {
        const decl = declarations.get(name);
        if (decl) {
          seen.add(name);
          for (const key of getOmittedKeys(decl, declarations, seen)) {
            omitted.add(key);
          }
        }
      }
    }
    return omitted;
  }

  if (typeNode.type === "TSTypeAliasDeclaration") {
    return getOmittedKeys(
      typeNode.typeAnnotation as AstNode | undefined,
      declarations,
      seen,
    );
  }

  if (typeNode.type === "TSIntersectionType") {
    const types = (typeNode.types as AstNode[] | undefined) ?? [];
    for (const member of types) {
      for (const key of getOmittedKeys(member, declarations, seen)) {
        omitted.add(key);
      }
    }
  }

  return omitted;
}

function getTypeName(node: AstNode | undefined): string | undefined {
  if (!node) return undefined;
  if (node.type === "Identifier") return (node as IdentifierNode).name;
  return undefined;
}

function getTypeArguments(node: AstNode): AstNode[] {
  const args = (node.typeArguments ?? node.typeParameters) as
    | AstNode
    | undefined;
  return (args?.params as AstNode[] | undefined) ?? [];
}

function extractStringLiterals(node: AstNode | undefined): string[] {
  if (!node) return [];
  if (node.type === "TSLiteralType") {
    const literal = node.literal as AstNode | undefined;
    if (literal?.type === "Literal" && typeof literal.value === "string") {
      return [literal.value];
    }
  }
  if (node.type === "TSUnionType") {
    const types = (node.types as AstNode[] | undefined) ?? [];
    return types.flatMap(extractStringLiterals);
  }
  return [];
}
