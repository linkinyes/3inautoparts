"use client";

import { useState, useMemo } from "react";
import Image from "next/image";

interface ProductInfo {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
  price: number | null;
  imageUrl: string | null;
  category: string | null;
}

interface GroupMapping {
  id: string;
  isPrimary: boolean;
  product: ProductInfo;
}

interface GroupNode {
  id: string;
  parentId: string | null;
  level: number;
  system: string;
  subsystem: string | null;
  groupCode: string;
  groupName: string;
  sortOrder: number;
  mappings: GroupMapping[];
  children: GroupNode[];
}

interface EpcBrowserProps {
  groups: Omit<GroupNode, "children">[];
}

function buildTree(
  flat: Omit<GroupNode, "children">[]
): GroupNode[] {
  const map = new Map<string, GroupNode>();
  const roots: GroupNode[] = [];

  for (const g of flat) {
    map.set(g.id, { ...g, children: [] });
  }
  for (const g of map.values()) {
    if (g.parentId && map.has(g.parentId)) {
      map.get(g.parentId)!.children.push(g);
    } else {
      roots.push(g);
    }
  }

  // Sort children by sortOrder
  const sortChildren = (nodes: GroupNode[]) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder);
    nodes.forEach((n) => sortChildren(n.children));
  };
  sortChildren(roots);
  return roots;
}

function TreeNode({
  node,
  selectedId,
  onSelect,
  depth,
}: {
  node: GroupNode;
  selectedId: string | null;
  onSelect: (id: string) => void;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <button
        onClick={() => {
          setExpanded(!expanded);
          onSelect(node.id);
        }}
        className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-1.5 transition-colors ${
          selectedId === node.id
            ? "bg-blue-50 text-blue-700 font-medium"
            : "text-foreground hover:bg-muted"
        }`}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
      >
        {hasChildren && (
          <svg
            className={`w-3.5 h-3.5 shrink-0 transition-transform ${
              expanded ? "rotate-90" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        )}
        {!hasChildren && <span className="w-3.5 shrink-0" />}
        <span className="truncate">{node.groupName}</span>
        <span className="ml-auto text-xs text-muted-foreground shrink-0">
          {node.mappings.length}
        </span>
      </button>
      {hasChildren && expanded && (
        <div className="transition-all">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductCard({ product }: { product: ProductInfo }) {
  return (
    <a
      href={`/products/${product.oem}`}
      className="block bg-card border border-border rounded-lg p-4 hover:shadow-md hover:border-border transition-all"
    >
      {product.imageUrl && (
        <div className="aspect-video bg-muted rounded-md mb-3 overflow-hidden">
          <Image
            src={product.imageUrl}
            alt={product.name}
            width={400}
            height={225}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <h4 className="font-medium text-sm text-foreground mb-1 line-clamp-2">
        {product.name}
      </h4>
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
        <span className="bg-muted px-1.5 py-0.5 rounded font-mono text-[11px]">
          {product.oem}
        </span>
        {product.brand && (
          <span className="bg-blue-50 text-primary px-1.5 py-0.5 rounded">
            {product.brand}
          </span>
        )}
      </div>
      {product.price != null && (
        <p className="text-lg font-semibold text-foreground">
          ¥{product.price.toLocaleString()}
        </p>
      )}
    </a>
  );
}

export function EpcBrowser({ groups }: EpcBrowserProps) {
  const tree = useMemo(() => buildTree(groups), [groups]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedGroup = useMemo(() => {
    if (!selectedId) return null;
    const find = (nodes: GroupNode[]): GroupNode | null => {
      for (const n of nodes) {
        if (n.id === selectedId) return n;
        const found = find(n.children);
        if (found) return found;
      }
      return null;
    };
    return find(tree);
  }, [tree, selectedId]);

  const products = useMemo(() => {
    if (!selectedGroup) return [];
    return selectedGroup.mappings.map((m) => m.product);
  }, [selectedGroup]);

  const totalGroups = groups.length;
  const totalProducts = groups.reduce(
    (sum, g) => sum + g.mappings.length,
    0
  );

  return (
    <div className="flex h-full min-h-screen bg-muted">
      {/* Left Panel: Tree */}
      <aside className="w-72 bg-card border-r border-border flex flex-col shrink-0">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="font-semibold text-sm text-foreground">
            EPC 分组浏览
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {totalGroups} 个分组 · {totalProducts} 个产品
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {tree.map((node) => (
            <TreeNode
              key={node.id}
              node={node}
              selectedId={selectedId}
              onSelect={setSelectedId}
              depth={0}
            />
          ))}
        </nav>
      </aside>

      {/* Right Panel: Products */}
      <main className="flex-1 overflow-y-auto p-6">
        {!selectedGroup && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                  />
                </svg>
              </div>
              <p className="text-muted-foreground text-sm">
                从左侧选择分组查看产品
              </p>
            </div>
          </div>
        )}

        {selectedGroup && (
          <>
            <div className="mb-6">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                {selectedGroup.system}
                {selectedGroup.subsystem && (
                  <>
                    <span>/</span>
                    <span>{selectedGroup.subsystem}</span>
                  </>
                )}
              </div>
              <h2 className="text-xl font-semibold text-foreground">
                {selectedGroup.groupName}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {products.length} 个产品
              </p>
            </div>

            {products.length === 0 && (
              <p className="text-muted-foreground text-sm">该分组暂无产品</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
